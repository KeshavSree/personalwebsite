import * as THREE from "three";

/** Give the compressed Home pose a closer view than the expanded palace. */
export function frameScrollablePalace(camera:THREE.OrthographicCamera,width:number,height:number,unfold:number){
  const aspect=width/height,extent=Math.max(8.2,6.2/aspect);
  camera.top=extent;camera.bottom=-extent;camera.left=-extent*aspect;camera.right=extent*aspect;
  const mobile=width<=760;
  const baseZoom=width>=1024?1.18:1.08;
  const homeMagnification=mobile?1.28:1.35;
  const magnification=THREE.MathUtils.lerp(homeMagnification,1,unfold);
  camera.zoom=baseZoom*magnification;
  const expandedCenter=mobile?.53:width>=1024?.79:.8;
  // The rightmost Home crown reaches 4.75 units from the view axis.
  const homeRightReach=4.75*baseZoom*homeMagnification/(2*extent*aspect);
  const homeCenter=Math.min(expandedCenter-(mobile?.025:.035),1-homeRightReach-12/width)-10/width;
  const center=THREE.MathUtils.lerp(homeCenter,expandedCenter,unfold);
  const verticalPan=mobile?.035:.075;
  camera.setViewOffset(width,height,-(center-.5)*width,-verticalPan*height,width,height);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
