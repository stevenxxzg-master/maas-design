import * as THREE from 'three'

/**
 * Create glowing balls that roll along paths on the mountain terrain.
 * Each ball follows a spiral path upward toward a peak.
 */
export function createRollingBalls(heightAt, peaks) {
  const group = new THREE.Group()
  const balls = []

  const ballConfigs = [
    { peakIndex: 0, color: 0x7a8290, emissive: 0x7a8290, radius: 0.25, speed: 0.15, spiralRadius: 6, startAngle: 0 },
    { peakIndex: 1, color: 0x8ec4c8, emissive: 0x8ec4c8, radius: 0.2, speed: 0.12, spiralRadius: 5, startAngle: Math.PI * 0.5 },
    { peakIndex: 2, color: 0xa0887a, emissive: 0xa0887a, radius: 0.22, speed: 0.18, spiralRadius: 5.5, startAngle: Math.PI },
    { peakIndex: 0, color: 0x9ea5b4, emissive: 0x9ea5b4, radius: 0.18, speed: 0.1, spiralRadius: 7, startAngle: Math.PI * 1.5 },
    { peakIndex: 3, color: 0xc8c4b0, emissive: 0xc8c4b0, radius: 0.15, speed: 0.2, spiralRadius: 4, startAngle: Math.PI * 0.3 },
  ]

  for (const config of ballConfigs) {
    const peak = peaks[config.peakIndex]
    const geometry = new THREE.SphereGeometry(config.radius, 16, 16)
    const material = new THREE.MeshStandardMaterial({
      color: config.color,
      emissive: config.emissive,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.5,
    })

    const mesh = new THREE.Mesh(geometry, material)

    // Glow effect - larger transparent sphere
    const glowGeometry = new THREE.SphereGeometry(config.radius * 2.5, 16, 16)
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: config.color,
      transparent: true,
      opacity: 0.15,
    })
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial)
    mesh.add(glowMesh)

    group.add(mesh)

    balls.push({
      mesh,
      glowMesh,
      peak,
      speed: config.speed,
      spiralRadius: config.spiralRadius,
      startAngle: config.startAngle,
      progress: Math.random(),
    })
  }

  function update(time) {
    for (const ball of balls) {
      ball.progress = (ball.progress + ball.speed * 0.005) % 1

      // Spiral path going upward
      const t = ball.progress
      const angle = ball.startAngle + t * Math.PI * 4
      const currentRadius = ball.spiralRadius * (1 - t * 0.85)
      const x = ball.peak.x + Math.cos(angle) * currentRadius
      const z = ball.peak.z + Math.sin(angle) * currentRadius
      const terrainY = heightAt(x, z)

      ball.mesh.position.set(x, terrainY + 0.3, z)

      // Pulsing glow
      const pulse = 0.12 + Math.sin(time * 3 + ball.startAngle) * 0.05
      ball.glowMesh.material.opacity = pulse

      // Rotate ball as it moves
      ball.mesh.rotation.x += ball.speed * 0.05
      ball.mesh.rotation.z += ball.speed * 0.03
    }
  }

  return { group, update }
}

/**
 * Create trail particles behind the rolling balls.
 */
export function createTrailParticles() {
  const particleCount = 300
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(particleCount * 3)
  const colors = new Float32Array(particleCount * 3)
  const sizes = new Float32Array(particleCount)
  const lifetimes = new Float32Array(particleCount)

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = 0
    positions[i * 3 + 1] = -100 // hidden initially
    positions[i * 3 + 2] = 0
    colors[i * 3] = 0.48
    colors[i * 3 + 1] = 0.51
    colors[i * 3 + 2] = 0.58
    sizes[i] = 0
    lifetimes[i] = 0
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

  const material = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const points = new THREE.Points(geometry, material)
  let nextParticle = 0

  function emit(x, y, z, color) {
    const idx = nextParticle % particleCount
    const pos = geometry.attributes.position
    const col = geometry.attributes.color

    pos.setXYZ(idx, x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3)
    col.setXYZ(idx, color.r, color.g, color.b)
    lifetimes[idx] = 1.0

    pos.needsUpdate = true
    col.needsUpdate = true
    nextParticle++
  }

  function update(dt) {
    const pos = geometry.attributes.position
    for (let i = 0; i < particleCount; i++) {
      if (lifetimes[i] > 0) {
        lifetimes[i] -= dt * 0.5
        pos.setY(i, pos.getY(i) + dt * 0.3)
        if (lifetimes[i] <= 0) {
          pos.setY(i, -100)
        }
      }
    }
    pos.needsUpdate = true
  }

  return { points, emit, update }
}
