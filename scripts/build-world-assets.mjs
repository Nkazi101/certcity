// Rebuild the city-view meshes from the Blender exports. The exports remain the close-up masters.
import { mkdir } from "node:fs/promises";
import { NodeIO, Logger } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dequantize, meshopt, prune, weld, join, flatten, dedup } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import { Vector3, Matrix4, Matrix3 } from "three";

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({"meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder});
const folder = "public/models/city-view";
await mkdir(folder, {recursive:true});

// Bake a short-range occlusion term into painted vertex colors. Sample occupied cells in the
// outward hemisphere only, so open walls stay bright and recesses retain their hue in shade.
function shade(doc) {
  const cells = new Set(), parts = [];
  const key = (x,y,z) => (Math.floor(x*6)*4096 + Math.floor(y*6))*4096 + Math.floor(z*6);
  const p = new Vector3(), n = new Vector3();
  for (const node of doc.getRoot().listNodes()) {
    const matrix = new Matrix4().fromArray(node.getWorldMatrix());
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const positions = prim.getAttribute("POSITION"), normals = prim.getAttribute("NORMAL");
      if (!normals || /glass|window|bulb/i.test(prim.getMaterial()?.getName())) continue;
      parts.push({prim,positions,normals,matrix});
      for (let i=0;i<positions.getCount();i++) {
        p.fromArray(positions.getElement(i,[])).applyMatrix4(matrix);
        cells.add(key(p.x,p.y,p.z));
      }
    }
  }
  const directions = [];
  for (let x=-1;x<=1;x++) for (let y=-1;y<=1;y++) for(let z=-1;z<=1;z++)
    if (x||y||z) directions.push(new Vector3(x,y,z).setLength(.26));
  for (const {prim,positions,normals,matrix} of parts) {
    const rotation = new Matrix3().getNormalMatrix(matrix);
    const color = prim.getAttribute("COLOR_0");
    const values = new Uint8Array(positions.getCount()*3);
    for (let i=0;i<positions.getCount();i++) {
      p.fromArray(positions.getElement(i,[])).applyMatrix4(matrix);
      n.fromArray(normals.getElement(i,[])).applyNormalMatrix(rotation);
      let neighbors = 0;
      for (const d of directions) if (d.dot(n)>.075 && cells.has(key(p.x+d.x,p.y+d.y,p.z+d.z))) neighbors++;
      const amount = Math.max(.68,1-neighbors*.039);
      const rgb = color?.getElement(i,[]) ?? [1,1,1];
      for (let k=0;k<3;k++) values[i*3+k]=Math.round(255*rgb[k]*amount);
    }
    prim.setAttribute("COLOR_0",doc.createAccessor().setType("VEC3").setNormalized(true)
      .setArray(values).setBuffer(positions.getBuffer()));
  }
}

for (const file of ["distant", "olive-corner/olive-and-13th","st-louis/oak","st-louis/upright-tree","st-louis/crossover","st-louis/sedan","st-louis/van"]) {
  const distant = file === "distant";
  const source = distant ? "olive-corner/olive-and-13th" : file;
  const doc = await io.read("public/models/"+source+".glb");
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  await doc.transform(dequantize(),flatten(),dedup(),join(),weld());
  const building = source.startsWith("olive");
  let before=0, after=0;
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const indices=prim.getIndices(), name=prim.getMaterial()?.getName() ?? "";
    if(!indices) continue;
    const count=indices.getCount();
    before+=count;
    const fine = building && !/leaf|stem|violet|rose|apricot|sage|bark|canopy/i.test(name);
    if(count>240 && !/paint|sign|glass|window/i.test(name)){
      const positions=prim.getAttribute("POSITION").getArray();
      const target = Math.floor(count * (distant ? .17 : fine ? .56 : .14) / 3) * 3;
      const [result] = MeshoptSimplifier.simplify(Uint32Array.from(indices.getArray()),positions,3,
        target, distant ? .035 : fine ? .00065 : building ? .003 : .015,["Permissive"]);
      // Clustering is limited to foliage where losing isolated leaves cannot open holes in a facade.
      const [cluster] = result.length > target * 1.5 && /leaf|foliage|canopy/i.test(name)
        ? MeshoptSimplifier.simplifySloppy(result, positions, 3, null, target, .025) : [result];
      if(result.length) prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(cluster.length ? cluster : result).setBuffer(indices.getBuffer()));
    }
    after+=prim.getIndices().getCount();
  }
  if(building) shade(doc);
  await doc.transform(prune(),meshopt({encoder:MeshoptEncoder,level:"high",quantizePosition:16}));
  await io.write(folder+"/"+(distant ? "distant-" : "")+source.split("/").pop()+".glb",doc);
  console.log(file,before/3,"→",after/3);
}
