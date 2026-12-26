// The same 8 by 8 sheet as rooms/goods. The shelves still ask for the same kinds, in the same order.
const words = [
  ["Beacon Blend","medium roast · 1 lb","bean"],["North Jetty","whole bean","tree"],["Cove Decaf","ground coffee","bean"],["Night Watch","dark roast","moon"],
  ["Pilot Chips","sea salt","wave"],["Puffin Pops","white cheddar","star"],["Orchard Rings","dried apple","leaf"],["Keel Crisps","kettle cooked","wheat"],
  ["Dory Oats","rolled oats","wheat"],["Gull Crackers","sea salt","wave"],["Millstone Bakes","cinnamon","star"],["Quay Tea","chamomile","flower"],
  ["Shore Cocoa","drinking chocolate","moon"],["Finch Rice","long grain","wheat"],["Shoal Salt","sea flakes","wave"],["Pine Hill","elbow pasta","wheat"],
  ["Galley Beans","baked beans","pot"],["Grange Peas","garden fresh","leaf"],["Harvest Bell","sweet corn","wheat"],["Herring Point","light tuna","fish"],
  ["Red Lantern","tomato soup","pot"],["Porch Milk","evaporated","drop"],["Windfall","sliced peaches","sun"],["Bay Beets","pickled","leaf"],
  ["Vanilla Mist","syrup","flower"],["Dock Caramel","syrup","star"],["Sugar Head","maple syrup","leaf"],["Low Hill","apple cider","tree"],
  ["Spring Spit","still water","drop"],["South Wharf","pepper sauce","chili"],["Lemon Shoal","lemonade","sun"],["Headland","sparkling water","wave"],
  ["Harbor Relief","20 tablets","cross"],["Cove C","orange","sun"],["Pine Syrup","cherry","leaf"],["Field Air","allergy relief","flower"],
  ["Cape Balm","ointment","cross"],["Sleepy Jetty","nighttime","moon"],["Salt Bay","rehydration","drop"],["Tide Patch","bandages","cross"],
  ["The Cedar House","Fiction",""],["Neap Tide","Poems",""],["Coastal Cooking","Vol. II",""],["On the Landing","Verse",""],
  ["Birds of the Sound","Field guide",""],["The 6:10 North","Stories",""],["Aboard the Tern","Voyages",""],["County Roads","Atlas",""],
  ["HARBOR","people · boats · food","wave"],["Gables","homes & gardens","flower"],["Galley","apple season","leaf"],["Fiddle","the fall issue","star"],
  ["Soundings","on the water","wave"],["High Tide","coastal living","sun"],["Birch","woodland walks","tree"],["Beacon","local news","moon"],
  ["Beach Rose","bar soap","flower"],["Soap Buoy","laundry powder","drop"],["Pine Wash","cleaner","tree"],["Sea Foam","hand lotion","flower"],
  ["Sunny Cove","sun cream","sun"],["Cub Care","diapers","moon"],["Bowline","dog food","star"],["Shore Lights","candles","moon"]
];
const paper = ["#35251f","#294537","#efe4cb","#6e3032","#c59c5e","#26455a","#e9dcc6","#435961"];
export function harborLabels(labels: { name: string; sub?:string; art?:string; fg: string; bg: string; ac: string; kind: string }[]) {
  labels.forEach((l,i)=>{
    const [name,sub,art] = words[i], p=(i+Math.floor(i/8)*3)%8, light=[2,4,6].includes(p);
    Object.assign(l, { name,sub,art });
    if (l.kind!=="carton" && l.kind!=="book") Object.assign(l, {
      bg:paper[p],fg:light?"#302621":"#f5e8ce",ac:light?"#994630":"#d3a365"
    });
  });
}
