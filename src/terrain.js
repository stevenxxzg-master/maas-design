import * as THREE from 'three'

/**
 * Create a low-poly mountain terrain with multiple peaks.
 * Returns the mesh and the heightAt(x, z) function for positioning objects on the surface.
 */
export function createMountainTerrain() {
  const width = 60
  const depth = 60
  const segW = 120
  const segD = 120

  const geometry = new THREE.PlaneGeometry(width, depth, segW, segD)
  geometry.rotateX(-Math.PI / 2)

  const positions = geometry.attributes.position
  const peaks = [
    { x: 0, z: -5, height: 12, radius: 8 },
    { x: -10, z: -12, height: 8, radius: 7 },
    { x: 12, z: -8, height: 9.5, radius: 7.5 },
    { x: -6, z: 2, height: 6, radius: 6 },
    { x: 8, z: 4, height: 5, radius: 5.5 },
    { x: -15, z: -6, height: 5.5, radius: 6 },
    { x: 18, z: -15, height: 7, radius: 7 },
  ]

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const z = positions.getZ(i)
    let y = 0

    for (const peak of peaks) {
      const dx = x - peak.x
      const dz = z - peak.z
      const dist = Math.sqrt(dx * dx + dz * dz)
      const influence = Math.max(0, 1 - dist / peak.radius)
      y += peak.height * influence * influence * (3 - 2 * influence)
    }

    // Add subtle noise
    y += Math.sin(x * 0.8) * Math.cos(z * 0.6) * 0.3
    y += Math.sin(x * 1.5 + z * 0.7) * 0.15

    positions.setY(i, y)
  }

  geometry.computeVertexNormals()

  // Color vertices based on height
  const colors = new Float32Array(positions.count * 3)
  const colorLow = new THREE.Color(0x1a1a2e)
  const colorMid = new THREE.Color(0x3d2c6e)
  const colorHigh = new THREE.Color(0x6c5ce7)
  const colorPeak = new THREE.Color(0xa29bfe)

  let maxY = 0
  for (let i = 0; i < positions.count; i++) {
    maxY = Math.max(maxY, positions.getY(i))
  }

  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i)
    const t = y / maxY
    let color

    if (t < 0.25) {
      color = colorLow.clone().lerp(colorMid, t / 0.25)
    } else if (t < 0.6) {
      color = colorMid.clone().lerp(colorHigh, (t - 0.25) / 0.35)
    } else {
      color = colorHigh.clone().lerp(colorPeak, (t - 0.6) / 0.4)
    }

    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.8,
    metalness: 0.2,
    side: THREE.DoubleSide,
  })

  const mesh = new THREE.Mesh(geometry, material)

  // Build a height lookup function
  function heightAt(wx, wz) {
    let y = 0
    for (const peak of peaks) {
      const dx = wx - peak.x
      const dz = wz - peak.z
      const dist = Math.sqrt(dx * dx + dz * dz)
      const influence = Math.max(0, 1 - dist / peak.radius)
      y += peak.height * influence * influence * (3 - 2 * influence)
    }
    y += Math.sin(wx * 0.8) * Math.cos(wz * 0.6) * 0.3
    y += Math.sin(wx * 1.5 + wz * 0.7) * 0.15
    return y
  }

  return { mesh, heightAt, peaks }
}
