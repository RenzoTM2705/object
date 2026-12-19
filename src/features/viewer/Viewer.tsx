import { ContactShadows, OrbitControls, useProgress } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { AgXToneMapping } from 'three'
import { Poster } from '@/features/configurator/Poster'
import { useMessages } from '@/i18n/locale'
import { useConfigurator } from '@/store/configurator'
import { CameraRig } from './CameraRig'
import { SceneCapture } from './SceneCapture'
import { ShoeModel } from './ShoeModel'
import { StudioEnvironment } from './StudioEnvironment'

/** Centro aproximado de la zapatilla (m): la órbita gira alrededor de él. */
const TARGET = [0, 0.055, 0] as const
const MIN_DISTANCE = 0.16
const MAX_DISTANCE = 1.2
const MIN_POLAR = 0.15
const MAX_POLAR = Math.PI * 0.86

export function Viewer({ onReady }: { onReady?: () => void }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      shadows={false}
      camera={{ position: [0.3, 0.17, 0.52], fov: 30, near: 0.01, far: 10 }}
      gl={{ antialias: true, alpha: true, toneMapping: AgXToneMapping, toneMappingExposure: 1.15, powerPreference: 'high-performance' }}
      onCreated={() => onReady?.()}
      className="touch-none"
    >
      {/* Estudio local: luces de área sintéticas, sin descargar HDRI de terceros. */}
      <StudioEnvironment />
      <ambientLight intensity={0.15} />
      <directionalLight position={[0.6, 1.2, 0.8]} intensity={0.9} />
      <CameraRig target={TARGET} minDistance={MIN_DISTANCE} maxDistance={MAX_DISTANCE} minPolar={MIN_POLAR} maxPolar={MAX_POLAR} />
      <SceneCapture />

      <Suspense fallback={null}>
        <ShoeModel />
        <ContactShadows position={[0, 0, 0]} scale={0.6} blur={2.4} opacity={0.42} far={0.2} resolution={512} frames={1} color="#1b1d1f" />
      </Suspense>

      <OrbitControls
        makeDefault
        target={[...TARGET]}
        enablePan={false}
        enableDamping
        dampingFactor={0.12}
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
        minPolarAngle={MIN_POLAR}
        maxPolarAngle={MAX_POLAR}
      />
    </Canvas>
  )
}

/** Progreso de descarga del modelo, sobre la imagen fija. */
export function ViewerProgress() {
  const t = useMessages()
  const { active, progress } = useProgress()
  const own = useConfigurator((s) => s.product.origin === 'importado')
  if (!active) return null
  return (
    <Poster>
      <output className="text-etiqueta text-tinta-suave">
        {own ? t.stage.loadingOwn : t.stage.loading} {Math.round(progress)} %
      </output>
    </Poster>
  )
}
