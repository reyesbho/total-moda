import { useState } from 'react'
import { FileDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
      toast.error('Error al descargar el reporte de ventas')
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
      toast.error('Error al descargar el reporte de inventario')
    } finally {
      setInventoryPending(false)
    }
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-gray-900">Reportes</h1>

      <div className="mt-6 flex flex-col gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-medium text-gray-900">Reporte de Ventas</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Descarga un archivo Excel con el detalle de ventas. Puedes filtrar por rango de fechas.
          </p>

          <div className="flex flex-wrap items-end gap-4 mt-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startDate">Fecha inicio</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-44"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="endDate">Fecha fin</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-44"
              />
            </div>

            <Button onClick={handleSalesReport} disabled={salesPending}>
              <FileDown className="h-4 w-4 mr-2" />
              {salesPending ? 'Descargando...' : 'Descargar Excel'}
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-lg font-medium text-gray-900">Reporte de Inventario</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Descarga un archivo Excel con el stock actual de todas las variantes de productos.
          </p>

          <div className="mt-4">
            <Button onClick={handleInventoryReport} disabled={inventoryPending}>
              <FileDown className="h-4 w-4 mr-2" />
              {inventoryPending ? 'Descargando...' : 'Descargar Excel'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
