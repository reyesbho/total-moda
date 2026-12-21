import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import axios from 'axios'
import { useAuthStore } from '@/auth/store/auth.store'
import { postLoginPath } from '@/auth/lib/redirect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BrandMark } from '@/components/custom/BrandMark'
import { FieldError } from '@/components/custom/FieldError'

interface LoginFormValues {
  email: string
  password: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useAuthStore((s) => s.login)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>()

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      await login(values.email, values.password)
      navigate(postLoginPath(location.state), { replace: true })
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const title = error.response?.data?.title as string | undefined
        setErrorMessage(title ?? 'Credenciales incorrectas')
      } else {
        setErrorMessage('Credenciales incorrectas')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link to="/" className="w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <BrandMark withWordmark />
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-2xl font-semibold tracking-tight">Inicia sesión</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Usa la cuenta que te dio quien administra la tienda.</p>

          <form className="mt-8 flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
            {errorMessage && (
              <div
                role="alert"
                className="flex gap-2.5 rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium">{errorMessage}</p>
                  <p className="mt-0.5 text-destructive/90">Revisa tu correo y contraseña e inténtalo de nuevo.</p>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                autoFocus
                placeholder="nombre@correo.com"
                className="h-10"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email', {
                  required: 'Escribe tu correo electrónico',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Escribe un correo válido, por ejemplo nombre@correo.com',
                  },
                })}
              />
              <FieldError id="email-error">{errors.email?.message}</FieldError>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="h-10 pr-11"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password', {
                    required: 'Escribe tu contraseña',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldError id="password-error">{errors.password?.message}</FieldError>
            </div>

            <Button type="submit" size="lg" className="mt-1 w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="animate-spin" />}
              {isLoading ? 'Iniciando sesión…' : 'Iniciar sesión'}
            </Button>
          </form>

          <p className="mt-8 text-sm text-muted-foreground">
            ¿Buscas el catálogo?{' '}
            <Link to="/products" className="font-medium text-foreground underline underline-offset-4 decoration-border hover:decoration-foreground">
              Ver productos
            </Link>
          </p>
        </div>
      </div>

      {/* Panel de marca — solo escritorio */}
      <div className="relative hidden overflow-hidden bg-brand lg:block" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_100%_0%,oklch(0.58_0.2_14)_0%,transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-end p-12 text-brand-foreground">
          <p className="font-montserrat text-5xl font-bold leading-none tracking-tight xl:text-6xl">TotalModa</p>
          <p className="mt-5 max-w-sm text-base leading-relaxed text-brand-foreground/80">
            Ventas, inventario, clientes y catálogo de la tienda en un solo lugar.
          </p>
        </div>
      </div>
    </div>
  )
}
