import * as THREE from "three";

/** Viewport-only framing keeps the foundation stationary through every pose. */
export function frameScrollablePalace(camera:THREE.OrthographicCamera,width:number,height:number){
  const aspect=width/height,extent=Math.max(8.2,6.2/aspect);
  camera.top=extent;camera.bottom=-extent;camera.left=-extent*aspect;camera.right=extent*aspect;
  // Leave room for the tallest expanded crown from the outset. Never pan or
  // zoom in response to a moving part: that would move the entire foundation.
  camera.zoom=width>=1024?1.18:1.08;
  const center=width<=760?.53:width>=1024?.79:.8;
  const verticalPan=width<=760?.035:.075;
  camera.setViewOffset(width,height,-(center-.5)*width,-verticalPan*height,width,height);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
