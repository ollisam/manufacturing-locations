// The sidebar groups these by continent, in the order they appear here.
//
// name, country    Shown in the sidebar as "City, Country".
// lat / lng        Right-click a spot in Google Maps to copy its coordinates.
//
// Everything below is optional and fills the details drawer. Leave out anything
// you don't have and its row disappears.
// facility, brand, types (a list of tags), specialization, products, formerly
// image            A file in the images folder.
// caption          For photos that show a product rather than the site itself.
// imageAlt         Describes a product photo to screen readers when it has no caption.
// address          A list of lines. addressLabel replaces the "Address" heading.
// mapSearch        What "View on maps" searches for, if Google Maps can't find the address.
//
// source is for your reference only and isn't shown on the page.
window.LOCATIONS = [
  {
    // Address from supplier directories. Older listings say 315 Jefferson St NE: please confirm.
    id: "olympia", continent: "North America", name: "Olympia", country: "United States", lat: 47.0379, lng: -122.9007,
    facility: "Naked Prosthetics",
    image: "images/olympia.jpg", // ossur-dam: MCPDriver_Woodworking_Lifestyle_Image_01
    caption: "MCPDriver finger prosthesis",
    brand: "Össur",
    types: ["Manufacturing"],
    specialization: "Finger and partial-hand prostheses",
    products: "PIPDriver, MCPDriver, ThumbDriver and GripLock Finger",
    address: ["310 Adams St NE", "Olympia, Washington 98501", "United States"],
    source: "https://www.agrability.org/supplier/naked-prosthetics-llc/",
  },
  {
    id: "warren", continent: "North America", name: "Warren", country: "United States", lat: 42.5145, lng: -83.0147,
    facility: "College Park Industries",
    image: "images/warren.jpg", // https://www.college-park.com/media/wysiwyg/cpi-building-719.jpg
    brand: "College Park",
    types: ["Headquarters", "Manufacturing", "R&D"],
    specialization: "Custom-built lower-limb prosthetics and components",
    address: ["27955 College Park Drive", "Warren, Michigan 48088", "United States"],
    source: "https://www.college-park.com/about/company/",
  },
  {
    id: "newburgh", continent: "North America", name: "Newburgh", country: "United States", lat: 41.5034, lng: -74.0104,
    facility: "Össur Newburgh",
    image: "images/newburgh.jpg", // ossur-dam: Livingskin_Lifestyle_Image_u52tfq
    caption: "LivingSkin silicone prosthesis",
    brand: "Össur",
    types: ["Specialized manufacturing"],
    specialization: "Upper-limb prosthetics and custom silicone prostheses",
    products: "LivingSkin",
    address: ["606 Broadway", "Newburgh, New York 12550", "United States"],
    source: "https://regwarden.com/facility/3008395545-ossur/",
  },
  {
    id: "orlando", continent: "North America", name: "Orlando", country: "United States", lat: 28.5384, lng: -81.3789,
    facility: "Össur Custom Solutions",
    image: "images/orlando.jpg", // https://media.ossur.com/ossur-dam/image/upload/Shared/Orlando_Fabrication_Aerial_01
    brand: "Össur",
    types: ["Manufacturing", "Custom fabrication", "Training"],
    specialization: "Custom prosthetic fabrication and clinical education",
    address: ["9545 S John Young Parkway", "Suite 100", "Orlando, Florida 32819", "United States"],
    source: "https://www.ossur.com/en-us/about-ossur/newsroom/ossur-orlando-moves",
  },
  {
    // Your suggested third-party photo needs permission, so it is not used:
    // https://www.tijuanaenlinea.com/wp-content/uploads/2022/05/Ossur-Mexico-Eduardo-Salcedo-Morin-protesis-inteligentes.jpg
    id: "tijuana", continent: "North America", name: "Tijuana", country: "Mexico", lat: 32.5149, lng: -117.0382,
    facility: "Össur Mexico",
    image: "images/tijuana.jpg", // ossur-dam: CTi3_Lifestyle_Clinical_Image_5_23
    caption: "CTi knee brace",
    brand: "Össur",
    types: ["Manufacturing"],
    specialization: "Prosthetics, prosthetic components and premium bracing",
    address: ["Blvd. Héctor Terán Terán 2102", "Edificio 1, Cañón del Padre", "22206 Tijuana, Baja California", "Mexico"],
    source: "https://www.accessdata.fda.gov/SCRIPTS/cdrh/cfdocs/cfRL/rl.cfm?rid=120298",
  },

  {
    id: "reykjavik", continent: "Europe", name: "Reykjavík", country: "Iceland", lat: 64.1466, lng: -21.9426,
    facility: "Össur Headquarters",
    image: "images/reykjavik.jpg", // https://media.ossur.com/image/upload/v1590665591/images/IS/grjothals_1-3_3000x2000.jpg
    brand: "Össur",
    types: ["Headquarters", "Manufacturing", "R&D"],
    specialization: "Advanced prosthetics, bionics and product development",
    address: ["Grjótháls 1–5", "110 Reykjavík", "Iceland"],
    source: "https://www.ossur.com/global/about-ossur/our-locations",
  },
  {
    id: "livingston", continent: "Europe", name: "Livingston", country: "Scotland", lat: 55.9029, lng: -3.5226,
    facility: "Össur Livingston",
    image: "images/livingston.jpg", // ossur-dam: Corp_News_Scottish_Enterprise_Ossur_001_23
    brand: "Össur",
    types: ["Manufacturing", "R&D"],
    specialization: "Upper-limb prosthetics and bionic hands",
    formerly: "Touch Bionics",
    address: ["Integration House", "Alba Business Park", "Livingston EH54 7EG", "West Lothian", "United Kingdom"],
    mapSearch: "EH54 7EG, United Kingdom",
    source: "https://www.ossur.com/global/about-ossur/our-locations",
  },
  {
    id: "doluje", continent: "Europe", name: "Dołuje", country: "Poland", lat: 53.4372, lng: 14.41,
    facility: "Össur Polska",
    image: "images/doluje.jpg", // ossur-dam: i-Digits_Gary_Holding_Wood_Image_en-global
    caption: "i-Digits partial-hand prosthesis",
    brand: "Össur",
    types: ["Manufacturing"],
    specialization: "Advanced upper-limb prosthetics and bionics",
    products: "i-Limb and i-Digits",
    address: ["Słoneczny Sad 3F", "72-002 Dołuje", "West Pomerania", "Poland"],
    source: "https://regwarden.com/facility/3048053032-ossur-polska-sp-z-o-o/",
  },
  {
    id: "luneburg", continent: "Europe", name: "Lüneburg", country: "Germany", lat: 53.2464, lng: 10.4115,
    facility: "Fior & Gentz Headquarters",
    image: "images/luneburg.jpg", // heinze.de 12610200: confirm usage rights before publication
    brand: "Fior & Gentz",
    types: ["Manufacturing", "R&D"],
    specialization: "Neuro orthotics, orthotic joints and components",
    address: ["Dorette-von-Stern-Straße 5", "21337 Lüneburg", "Germany"],
    source: "https://www.fior-gentz.de/unternehmen.html",
  },
  {
    // TODO: confirm the street address internally before publication
    id: "celle", continent: "Europe", name: "Celle", country: "Germany", lat: 52.6226, lng: 10.0815,
    facility: "Össur Socket Solutions",
    image: "images/celle.jpg", // ossur-dam: Direct-Socket-TF_Product-Image_08
    imageAlt: "Prosthetic socket",
    brand: "Össur",
    types: ["Specialized manufacturing"],
    specialization: "Customized prosthetic sockets and fabrication",
    formerly: "Prolutions GmbH",
    address: ["Sprengerstraße 44I", "29223 Celle", "Germany"],
  },
  {
    id: "emmering", continent: "Europe", name: "Emmering", country: "Germany", lat: 48.1792, lng: 11.2806,
    facility: "Streifeneder ortho.production",
    image: "images/emmering.jpg", // streifeneder.com/en/academy: werkstatt.jpg
    caption: "Streifeneder workshop",
    brand: "Streifeneder",
    types: ["Manufacturing"],
    specialization: "Prosthetics, orthotics, orthopedic components and workshop equipment",
    address: ["Moosfeldstraße 10", "82275 Emmering", "Germany"],
    source: "https://streifeneder.com/en/imprint/",
  },

  {
    // Össur outsources soft goods to China and doesn't publish the factory's city or address.
    // The address is Össur's Shanghai office.
    id: "shanghai", continent: "Asia", name: "Shanghai", country: "China", lat: 31.2304, lng: 121.4737,
    facility: "Össur China",
    image: "images/china.jpg", // images/bracing-and-supports/formfit/Ossur-Formfit-Pro-Ankle-Foldlock
    caption: "Formfit Pro ankle support",
    brand: "Össur",
    types: ["Outsourced manufacturing"],
    specialization: "Soft goods for bracing and supports",
    addressLabel: "Regional office",
    address: ["2F, W16 B", "No. 1801 Hongmei Road", "200233 Shanghai", "China"],
    mapSearch: "1801 Hongmei Road, 200233 Shanghai, China",
    source: "https://www.ossur.com/global/investor-relations/our-business/our-business-model",
  },
];
