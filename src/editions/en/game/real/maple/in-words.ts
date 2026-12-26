// Small print drawn by the shared props. The signs and the menus still go through sign and boardText.
const words: Record<string,string> = {
  "$ 10":"$10","SALIDA":"EXIT","EXTINTOR":"FIRE EXTINGUISHER","PQS · 6 kg":"DRY CHEMICAL","COBRAR":"CHARGE",
  "Menú":"Menu","Escanéame":"Scan for menu","¡Gracias!":"Thank you!","CUIDADO":"CAUTION","PISO MOJADO":"WET FLOOR",
  "RUTA DE EVACUACIÓN":"EVACUATION ROUTE","Usted está aquí":"You are here","Ruta de salida":"Exit route",
  "Extintor":"Extinguisher","No corra · No grite":"Walk calmly","Emergencias: 911":"Emergency 911",
  "Gel antibacterial":"Hand sanitizer", "Factura":"Invoice", "Recibo":"Receipt", "Horario":"Hours", "Inventario":"Inventory",
  "Orgánico":"Compost", "Reciclable":"Recycling", "Otros":"Trash", "Pagar luz":"Pay power bill", "viernes":"Friday",
  "Llamar al":"Call the", "proveedor":"supplier", "Turnos":"Shifts", "Lu Ma Mi Ju Vi":"M Tu W Th F",
  "¡No olvidar":"Remember", "llaves!":"the keys!", "Pedido:":"Order", "3 cajas":"3 boxes"
};
export const houseWord = (text: string) => Object.prototype.hasOwnProperty.call(words,text) ? words[text] : text;
