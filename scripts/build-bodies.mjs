// Evaluate the same fitting code as the browser fallback, with the same Three loader and joint order.
import { readFile, writeFile } from "node:fs/promises";
import { Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { MeshoptSimplifier } from "meshoptimizer";
import ts from "typescript";

const regions = await readFile("lib/scene/cloth-regions.ts", "utf8");
const source = await readFile("lib/scene/prepare-body.ts", "utf8");
const { outputText } = ts.transpileModule(regions + source.replace('import { Region } from "./cloth-regions";', "")
  .replace('"three"', JSON.stringify(import.meta.resolve("three"))), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { prepareBody } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({ name: "EXT_texture_webp", loadTexture: async () => new Texture() }));
await MeshoptSimplifier.ready;
const levels = [];
// Retain the original joint weights, UVs and clothing. Only index buffers change between levels.
function reduce(geometry, targets) {
  const { position } = geometry.attributes;
  const points = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    for (let c = 0; c < 3; c++) points[3 * i + c] = position.getComponent(i, c);
  }
  const indices = Uint32Array.from(geometry.index.array);
  for (const target of targets) {
    const [result] = MeshoptSimplifier.simplify(indices, points, 3, target * 3, .019, ["Permissive"]);
    if (!result.length || position.count > 65535) throw Error("Invalid character mesh");
    levels.push(Buffer.from(new Uint32Array([position.count, result.length]).buffer),
      Buffer.from(Uint16Array.from(result).buffer));
  }
}
const header = new Uint32Array([0x43435402, 0, 0, 0]);
const chunks = [Buffer.from(header.buffer)];
for (const body of ["man", "woman"]) {
  const data = await readFile("public/models/people/" + body + ".glb");
  const { scene } = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), "");
  scene.updateMatrixWorld(true);
  let mesh;
  scene.traverse(child => {
    if (child.isSkinnedMesh && /Superhero/i.test(child.material.name)) mesh = child;
  });
  mesh.skeleton.update();
  const source = mesh.geometry;
  const count = source.attributes.position.count;
  header[body === "man" ? 1 : 2] = count;
  for (const build of ["ordinary", "sturdy", "slight"]) {
    mesh.geometry = source.clone();
    const { inflate, height } = prepareBody(mesh, build, body);
    if (build === "ordinary") reduce(mesh.geometry, [1350, 4400]);
    const result = new ArrayBuffer(8 + Math.ceil(count * 18 / 4) * 4);
    new Float32Array(result, 0, 2).set([inflate, height]);
    const positions = new Float32Array(result, 8, count * 3);
    const normals = new Int8Array(result, 8 + count * 12, count * 3);
    const { position, normal, cloth, clothOver, clothEdge } = mesh.geometry.attributes;
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < 3; c++) {
        positions[i * 3 + c] = position.getComponent(i, c);
        normals[i * 3 + c] = Math.round(normal.getComponent(i, c) * 127);
      }
    }
    for (const [i, attribute] of [cloth, clothOver, clothEdge].entries()) {
      new Uint8Array(result, 8 + count * (15 + i), count).set(attribute.array);
    }
    chunks.push(Buffer.from(result));
  }
}
const hair = await readFile("public/models/people/hair.glb");
const model = await loader.parseAsync(hair.buffer.slice(hair.byteOffset, hair.byteOffset + hair.byteLength), "");
model.scene.traverse(child => { if (child.isSkinnedMesh) reduce(child.geometry, [240, 660]); });
chunks.push(...levels);
header[3] = chunks.reduce((bytes, chunk) => bytes + chunk.length, 0);
await writeFile("public/models/city-view/bodies.bin", Buffer.concat(chunks));
console.log("Fitted six body types in", header[3], "bytes");
