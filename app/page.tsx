import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ContactForm } from "./components/contact-form"

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-card text-foreground p-4 border-b border-border">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">Tattoo Studio</h1>
          <nav>
            <ul className="flex space-x-4">
              <li>
                <Link href="/" className="hover:text-primary">
                  Inicio
                </Link>
              </li>
              <li>
                <Link href="#contacto" className="hover:text-primary">
                  Contacto
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-primary">
                  Admin
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-card text-foreground py-20 border-b border-border">
          <div className="container mx-auto text-center">
            <h2 className="text-4xl font-bold mb-4">Arte en tu piel</h2>
            <p className="text-xl mb-8">Diseños únicos y personalizados para expresar tu estilo</p>
            <Button asChild>
              <Link href="#contacto">Contáctanos</Link>
            </Button>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contacto" className="py-16 bg-background">
          <div className="container mx-auto">
            <h2 className="text-3xl font-bold text-center mb-10">Contáctanos</h2>
            <div className="max-w-md mx-auto bg-card p-8 rounded-lg shadow-md border border-border">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-card text-foreground p-6 border-t border-border">
        <div className="container mx-auto text-center">
          <p>&copy; {new Date().getFullYear()} Tattoo Studio. Todos los derechos reservados.</p>
          <div className="mt-2">
            <Link href="/admin/login" className="text-muted-foreground hover:text-foreground">
              Acceso administradores
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

