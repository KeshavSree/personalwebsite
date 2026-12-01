import * as THREE from "three";

/** Cache each rigid crown's bounds; only its parent transform changes in motion. */
export function createCrownFraming(root:THREE.Object3D){
  const crowns=root.getObjectsByProperty("name","reference-arched-spire").map(object=>{
    object.updateWorldMatrix(true,true);
    const bounds=new THREE.Box3().setFromObject(object).applyMatrix4(object.matrixWorld.clone().invert());
    const corners:THREE.Vector3[]=[];
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corners.push(new THREE.Vector3(x,y,z));
    return {object,corners};
  });
  const point=new THREE.Vector3();
  return {
    /** Extra downward view offset needed to keep every crown below the top inset. */
    requiredDownwardPan(camera:THREE.OrthographicCamera,height:number){
      const inset=Math.min(32,Math.max(20,height*.035));
      const topLimit=1-2*inset/height;
      let highest=-Infinity;
      camera.updateMatrixWorld();
      for(const {object,corners} of crowns){
        object.updateWorldMatrix(true,false);
        for(const corner of corners)highest=Math.max(highest,point.copy(corner).applyMatrix4(object.matrixWorld).project(camera).y);
      }
      return Math.max(0,(highest-topLimit)/2);
    },
  };
}
