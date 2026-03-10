import * as THREE from 'three'

/**
 * Create floating ambient particles that drift in the scene.
 */
export function createAmbientParticles() {
  const count = 500
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(count * 3)
  const velocities = []

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 60
    positions[i * 3 + 1] = Math.random() * 20
    positions[i * 3 + 2] = (Math.random() - 0.5) * 60
    velocities.push({
      x: (Math.random() - 0.5) * 0.01,
      y: Math.random() * 0.01 + 0.005,
      z: (Math.random() - 0.5) * 0.01,
    })
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const material = new THREE.PointsMaterial({
    color: 0x6a7080,
    size: 0.06,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const points = new THREE.Points(geometry, material)

  function update(time) {
    const pos = geometry.attributes.position
    for (let i = 0; i < count; i++) {
      let x = pos.getX(i) + velocities[i].x
      let y = pos.getY(i) + velocities[i].y
      let z = pos.getZ(i) + velocities[i].z

      // Reset particles that float too high
      if (y > 22) {
        y = 0
        x = (Math.random() - 0.5) * 60
        z = (Math.random() - 0.5) * 60
      }

      // Gentle wave motion
      x += Math.sin(time * 0.5 + i * 0.1) * 0.002

      pos.setXYZ(i, x, y, z)
    }
    pos.needsUpdate = true

    // Breathing opacity
    material.opacity = 0.3 + Math.sin(time * 0.8) * 0.1
  }

  return { points, update }
}

/**
 * Create grid lines on the terrain for tech aesthetic.
 */
export function createGridLines(heightAt) {
  const group = new THREE.Group()
  const gridColor = 0x282c38
  const lineMaterial = new THREE.LineBasicMaterial({
    color: gridColor,
    transparent: true,
    opacity: 0.15,
  })

  const range = 28
  const step = 2

  // X-axis lines
  for (let z = -range; z <= range; z += step) {
    const points = []
    for (let x = -range; x <= range; x += 0.5) {
      const y = heightAt(x, z) + 0.05
      points.push(new THREE.Vector3(x, y, z))
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points)
    group.add(new THREE.Line(geometry, lineMaterial))
  }

  // Z-axis lines
  for (let x = -range; x <= range; x += step) {
    const points = []
    for (let z = -range; z <= range; z += 0.5) {
      const y = heightAt(x, z) + 0.05
      points.push(new THREE.Vector3(x, y, z))
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points)
    group.add(new THREE.Line(geometry, lineMaterial))
  }

  return group
}
