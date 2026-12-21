import { useState } from 'react'
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { toast } from 'sonner'
import {
  downloadSalesReportAction,
  downloadInventoryReportAction,
} from '@/admin/actions/reports/getReports.action'

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportsPage() {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [salesPending, setSalesPending] = useState(false)
  const [inventoryPending, setInventoryPending] = useState(false)

  async function handleSalesReport() {
    setSalesPending(true)
    try {
      const blob = await downloadSalesReportAction({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })
      triggerDownload(blob, 'reporte-ventas.xlsx')
    } catch {
      toast.error('No se pudo generar el reporte de ventas', { description: 'Revisa tu conexión e inténtalo de nuevo.' })
    } finally {
      setSalesPending(false)
    }
  }

  async function handleInventoryReport() {
    setInventoryPending(true)
    try {
      const blob = await downloadInventoryReportAction()
      triggerDownload(blob, 'reporte-inventario.xlsx')
    } catch {
      toast.error('No se pudo generar el reporte de inventario', { description: 'Revisa tu conexión e inténtalo de nuevo.' })
    } finally {
      setInventoryPending(false)
    }
  }

  return (
    <div>
      <PageHeader title="Reportes" description="Descarga la información de la tienda en Excel para analizarla o archivarla." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <FileSpreadsheet className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <CardTitle>Ventas</CardTitle>
                <CardDescription>Detalle de cada venta. Deja las fechas vacías para incluir todo el historial.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-end gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="startDate">Desde</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="endDate">Hasta</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={handleSalesReport} disabled={salesPending} className="w-full sm:w-fit">
              {salesPending ? <Loader2 className="animate-spin" /> : <FileDown />}
              {salesPending ? 'Generando…' : 'Descargar ventas'}
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <FileSpreadsheet className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <CardTitle>Inventario</CardTitle>
                <CardDescription>Stock actual de todas las variantes de producto.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-end">
            <Button onClick={handleInventoryReport} disabled={inventoryPending} className="w-full sm:w-fit">
              {inventoryPending ? <Loader2 className="animate-spin" /> : <FileDown />}
              {inventoryPending ? 'Generando…' : 'Descargar inventario'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
