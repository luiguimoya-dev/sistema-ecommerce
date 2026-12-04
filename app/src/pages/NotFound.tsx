import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-display text-8xl font-extrabold text-brand">404</p>
      <h1 className="mt-4 text-3xl font-bold">No encontramos esta página</h1>
      <p className="mt-2 text-ink-soft">Puede que el producto ya no esté disponible.</p>
      <Link to="/catalogo" className="btn-primary mt-8">Ver catálogo</Link>
    </div>
  )
}
