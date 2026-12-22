import jsPDF from 'jspdf'
import { applyPlugin } from 'jspdf-autotable'

// jspdf-autotable 5 patches jsPDF on import only when a global window.jsPDF exists. An ES module
// build has none, so doc.autoTable is missing unless the plugin is registered here.
applyPlugin(jsPDF)

export default jsPDF
