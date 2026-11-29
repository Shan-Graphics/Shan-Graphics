import { Download, Printer } from 'lucide-react'
import Sheet from '../components/Sheet.jsx'
import Receipt, { receiptRows, saveReceiptImage } from '../components/Receipt.jsx'
import { receiptDataFromOrder } from '../lib/receipt.js'
import { DEFAULT_SETTINGS } from '../config.js'
import { useDocument } from '../hooks/useFirestore.js'

// Shows the customer's receipt for an order, the same one they saw after ordering
export default function ReceiptSheet({ open, order, onClose }) {
  const { data } = useDocument('settings', 'site')
  const s = { ...DEFAULT_SETTINGS, ...(data || {}) }
  const rows = order ? receiptRows(receiptDataFromOrder(order), s) : []
  const no = order ? receiptDataFromOrder(order).no : ''
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Customer receipt"
      footer={
        <>
          <button className="btn ghost grow" onClick={() => saveReceiptImage(rows, no)}>
            <Download size={16} /> Save image
          </button>
          <button className="btn primary grow" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </button>
        </>
      }
    >
      {order && <Receipt rows={rows} />}
    </Sheet>
  )
}
