// Die 29 Vögel aus dem Bestimmungsfaltblatt (nur Namen).
// alt = zweiter Name, der im Faltblatt mit angegeben ist.
window.BIRDS = [
  {id: "buchfink", name: "Buchfink", confuse: ["gimpel","haussperling","gruenfink"]},
  {id: "gartenrotschwanz", name: "Gartenrotschwanz", confuse: ["hausrotschwanz","rotkehlchen"]},
  {id: "rotkehlchen", name: "Rotkehlchen", confuse: ["gartenrotschwanz","gimpel"]},
  {id: "bachstelze", name: "Bachstelze", confuse: ["gebirgsstelze"]},
  {id: "mehlschwalbe", name: "Mehlschwalbe", confuse: ["rauchschwalbe","mauersegler"]},
  {id: "mauersegler", name: "Mauersegler", confuse: ["mehlschwalbe","rauchschwalbe"]},
  {id: "gruenfink", name: "Grünfink", confuse: ["buchfink","goldammer","kohlmeise"]},
  {id: "hausrotschwanz", name: "Hausrotschwanz", confuse: ["gartenrotschwanz","amsel"]},
  {id: "wacholderdrossel", name: "Wacholderdrossel", confuse: ["feldlerche","star"]},
  {id: "gebirgsstelze", name: "Gebirgsstelze", confuse: ["bachstelze","kohlmeise"]},
  {id: "rauchschwalbe", name: "Rauchschwalbe", confuse: ["mehlschwalbe","mauersegler"]},
  {id: "ringeltaube", name: "Ringeltaube", confuse: ["tuerkentaube"]},
  {id: "stieglitz", name: "Stieglitz", alt: "Distelfink", confuse: ["buchfink","gimpel"]},
  {id: "gimpel", name: "Gimpel", alt: "Dompfaff", confuse: ["rotkehlchen","buchfink","stieglitz"]},
  {id: "feldlerche", name: "Feldlerche", confuse: ["haussperling","wacholderdrossel","goldammer"]},
  {id: "moenchsgrasmuecke", name: "Mönchsgrasmücke", confuse: ["kohlmeise","haussperling"]},
  {id: "tuerkentaube", name: "Türkentaube", confuse: ["ringeltaube"]},
  {id: "blaumeise", name: "Blaumeise", confuse: ["kohlmeise","kleiber"]},
  {id: "goldammer", name: "Goldammer", confuse: ["gruenfink","haussperling"]},
  {id: "neuntoeter", name: "Neuntöter", confuse: ["haussperling","buchfink"]},
  {id: "star", name: "Star", confuse: ["amsel","saatkraehe"]},
  {id: "kleiber", name: "Kleiber", confuse: ["blaumeise","buntspecht"]},
  {id: "kohlmeise", name: "Kohlmeise", confuse: ["blaumeise","moenchsgrasmuecke"]},
  {id: "saatkraehe", name: "Saatkrähe", confuse: ["amsel","star"]},
  {id: "zaunkoenig", name: "Zaunkönig", confuse: ["haussperling","feldlerche"]},
  {id: "haussperling", name: "Haussperling", alt: "Spatz", confuse: ["feldlerche","buchfink","goldammer"]},
  {id: "amsel", name: "Amsel", alt: "Schwarzdrossel", confuse: ["star","hausrotschwanz","saatkraehe"]},
  {id: "buntspecht", name: "Buntspecht", confuse: ["kleiber"]},
  {id: "eichelhaeher", name: "Eichelhäher", confuse: ["ringeltaube","neuntoeter"]}
];

// Vögel, die im Faltblatt mit rotem Haken markiert waren
window.FLYER_MARKED = ["mauersegler", "rauchschwalbe", "ringeltaube", "moenchsgrasmuecke", "tuerkentaube", "blaumeise", "kohlmeise", "kleiber", "saatkraehe", "buntspecht", "eichelhaeher"];
