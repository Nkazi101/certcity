import * as THREE from "three";
import { observeDesk } from "./desk-work";

// A folded routing slip. Its tabs correspond to actual attachments and
// marks. The support desk uses one stack of ten tickets per queue slot.
export function deskTicket(scene: THREE.Scene, canvas: HTMLCanvasElement, anchor: THREE.Vector3, invalidate: () => void) {
  const group = new THREE.Group();
  const box = new THREE.BoxGeometry();
  const paper = new THREE.MeshStandardMaterial({ color: 0xfff4d4 });
  const ink = new THREE.MeshStandardMaterial({ color: 0x34515a });
  const tab = new THREE.MeshStandardMaterial();
  const piece = (material: THREE.Material, x:number,y:number,z:number,w:number,h:number,d:number) => {
    const mesh = new THREE.Mesh(box,material);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  };
  piece(ink,0,0,0,.84,.06,.59);
  piece(paper,0,.05,0,.79,.05,.54);
  piece(tab,-.31,.09,0,.085,.03,.54);
  piece(ink,-.04,.09,-.16,.33,.025,.035);
  const marks = Array.from({length:8}, (_,i) => piece(tab,0,.1,i*.046-.09,.27,.03,.032));
  const queue = Array.from({length:4}, (_,i) => piece(paper,(i%2)*.37-.18,.18,Math.floor(i/2)*.25-.1,.32,.18,.2));
  group.visible = false;
  scene.add(group);
  const stop = observeDesk(work => {
    group.visible = !!work;
    if (work) {
      const [x,y,z] = work.at ?? [anchor.x,anchor.y,anchor.z];
      group.position.set(x, Math.max(.96,y) + .12, z);
      group.rotation.x = .28;
      group.rotation.y = -.18;
      if (!work.at && work.lane != null) group.position.x += ((work.lane % 5) - 2)*.36;
      tab.color.set({editing:0xd39342, routed:0x277892, accepted:0x197452, review:0xc14d32}[work.status]);
      marks.forEach((mark,i) => {
        mark.visible = i < work.marks.length;
        mark.position.x = -.07 + ((work.marks[i] ?? 0)%5)*.06;
      });
      queue.forEach((stack,i) => { stack.visible = (work.queue ?? 0) > i*10; });
      canvas.dataset.deskWork = [work.desk,work.status,work.marks.join("."),work.lane ?? "",work.queue ?? ""].join("/");
    } else delete canvas.dataset.deskWork;
    invalidate();
  });
  return () => {
    stop();
    scene.remove(group);
    box.dispose();
    for (const material of [paper,ink,tab]) material.dispose();
  };
}
