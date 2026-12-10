// Mythri Enclave · 3D live plot model · workstream A (renderer, site, statuses, labels, UI, tours).
// World frame per ../data/frame.js: metres, +X east, -Z north. 2D helpers below use {x, y} where y = world z.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as FRAME from '../data/frame.js';
const { makeFrame } = FRAME;
import { PALETTES, resolvePalette } from './palettes.js';

/* ================= constants ================= */
const FEED = 'https://mythri-plots-feed.busyfox.workers.dev/', FALLBACK = '../data/plots-live.json';
const WA = '916363626204', PLAN2D = 'https://work.busyfox.in/mythri-options/options/1-survey-sheet/';
const MSG = { plot: no => tl('wa.plot', { no }), gen: () => tl('wa.gen') };
const FACING_ON = true, FACING_NOTE_ON = true;
/* ================= language: EN | తెలుగు =================
   One choice for every PRID page on work.busyfox.in: localStorage "prid.lang"; ?lang=te|en overrides it (set in <head>).
   Telugu is everyday Rayalaseema speech: common English words in Telugu script. Plot numbers, phones and digits stay as they are. */
const DICT = {
  en: {
    stage: '3D model of the Mythri Enclave layout', hint: 'Drag to turn the model, pinch or scroll to zoom. Use the plot list to pick a plot by keyboard.',
    road: 'RTPP-Proddatur Road', town: 'Rameshwaram, Proddatur', modebar: 'Choose a view', 'm.model': ' Model',
    views: 'Camera views', 'v.overview': 'Overview', 'v.arch': 'Entrance', 'v.tour': 'Tour', compass: 'Compass',
    panel: 'Plots, amenities and nearby places', grab: 'Show or hide the plot finder',
    'c.available': 'Available', 'c.sold': 'Sold', 'c.hold': 'On hold',
    'tz.site.aria': 'See all amenities', 'tz.site': '8 features ›', 'tz.near.aria': 'See nearby landmarks', 'tz.near': '4 landmarks ›',
    'tab.plots': 'Plots', 'tab.site': 'Amenities', 'tab.near': 'Nearby', find: 'Find a plot', search: 'Search plot number',
    'f.size': 'Size', 'f.facing': 'Facing', 'band.s': 'Under 5 cents', 'band.m': '5 to 7 cents', 'band.l': '7 cents and above',
    'f.avail': 'Show available only', 'f.clear': 'Clear all', filters: 'Filters',
    'face.North': 'North', 'face.South': 'South', 'face.East': 'East', 'face.West': 'West', 'face.Corner': 'Corner', 'face.North-East': 'North-East', 'face.South-East': 'South-East', 'face.South-West': 'South-West', 'face.North-West': 'North-West',
    promise: 'We build it first, then we sell it. Walk the roads and check the drainage before you decide.',
    infra: 'Infrastructure', dir: 'Directions to the site', 'dir.sub': 'Opens Google Maps',
    'near.note': 'Distances are by road from the layout gate, rounded. Flyover, temple and JSW Steel Plant distances are from PRID.',
    talk: 'Talk to us', vinod: 'Vinod Reddy', vishal: 'Vishal Reddy',
    'foot.note': 'Plot status shown is indicative. Please confirm with our team. Price on request.',
    'fps.msg': 'is struggling with the 3D model.', 'fps.link': 'Open the 2D model', 'fps.keep': 'Keep 3D', 'fps.dismiss': 'Dismiss',
    'fps.device': 'This device', 'fps.phone': 'This phone',
    'ld.loc': 'RTPP-Proddatur Road, Rameshwaram, Proddatur', 'ld.prep': 'Preparing the model', 'ld.read': 'Reading the layout', 'ld.type': 'Setting the type',
    'ld.build': 'Building plots, roads and wall', 'ld.env': 'Placing the surroundings', 'ld.glb': 'Loading the site model', 'ld.light': 'Lighting the site', 'ld.ready': 'Ready',
    nogl: "This device can't show the 3D model.", 'nogl.link': 'Open the 2D plan',
    'st.available': 'Available', 'st.hold': 'On hold', 'st.sold': 'Sold', 'st.line.hold': 'Held for a buyer. Ask to be told if it opens up.',
    'wa.btn': 'Enquire on WhatsApp', 'wa.plotBtn': ({ no }) => `Enquire about Plot ${no}`,
    'wa.plot': ({ no }) => `Hi, I'm interested in Plot ${no} at Mythri Enclave, Proddatur. Please share the price and details.`,
    'wa.gen': "Hi, I'm interested in plots at Mythri Enclave, Proddatur. Please share availability and price.",
    plot: ({ no }) => `Plot ${no}`, cents: ({ c }) => `${c} cents`, sqyd: ({ n }) => `${n} sq yd`, sqft: ({ n }) => `${n} sq ft`,
    noPlot: ({ no }) => `There's no Plot ${no} on this plan. Check the number and try again.`,
    updated: ({ t }) => `Updated ${t}`, lastSaved: 'Last saved plan',
    feedmsg: ({ wa }) => `Showing the last saved plan. Ask us on <a href="${wa}" target="_blank" rel="noopener">WhatsApp</a> for the latest status.`,
    choose: 'Choose a plot from the list or tap one on the model.',
    'cap.day': ({ t }) => `Shadows show the real morning sun, ${t} today`, 'cap.eve': ({ t }) => `Evening light, ${t} · street lights on`,
    'tour.arrival': 'Arrival', 'tour.where': 'Mythri Enclave · Rameshwaram, Proddatur', 'tour.ent': 'The entrance', 'tour.arch': 'Grand Entrance Arch',
    'tour.inside': 'Inside', 'tour.roads': '30 ft CC roads · avenue plantation', 'tour.built': 'Built first', 'tour.builtSub': 'Compound wall · solar fencing · street lights',
    'tour.yours': 'Your plot',
    match: ({ n, na }) => `${n} plot${n === 1 ? '' : 's'} match · ${na} available now`,
    noMatch: ({ wa }) => `No plots match right now. Try another size or facing, or ask us on <a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>.`,
    'facing.check': 'Facing shared on enquiry', 'facing.check.short': 'facing on enquiry', twoRoads: 'Two roads', corner: 'Corner',
    listAria: ({ no, c, st }) => `Plot ${no}, ${c} cents, ${st}`,
    close: 'Close plot card', simBtn: 'Show similar plots', simLead: 'Available plots of a similar size, nearest first:',
    call: 'Call', share: 'Share', area: 'Area', facing: 'Facing', price: 'Price', onReq: 'On request',
    fnote: 'Facing is from the layout plan. Please confirm with our team.',
    copied: ({ no }) => `Link copied. It opens on Plot ${no}.`, shareTitle: ({ no }) => `Plot ${no} · Mythri Enclave`, shareText: ({ no }) => `Plot ${no} at Mythri Enclave, Proddatur`,
    landmarks: 'Landmarks', planAria: 'Site plan of Mythri Enclave with every plot and its status', zin: 'Zoom in', zout: 'Zoom out', fit: 'Show the whole site', fitT: 'Whole site', northArrow: 'North arrow',
    entrance: 'Entrance', 'env.To Proddatur': 'To Proddatur', 'env.To RTPP': 'To RTPP',
    'i.road': 'CC roads', 'i.road.s': '30 ft wide roads inside the layout', 'i.drain': 'Underground drainage', 'i.bolt': 'Electricity', 'i.drop': 'Water supply',
    'i.arch': 'Grand entrance arch', 'i.arch.s': 'At the gate on RTPP-Proddatur Road', 'i.wall': 'Compound wall', 'i.wall.s': 'Around the layout',
    'i.solar': 'Solar fencing', 'i.tree': 'Avenue plantation', 'i.tree.s': 'Trees along the roads',
    'lm.fly': 'New RTPP flyover', 'lm.fly.s': 'Signal-free access', 'lm.fly.d': 'Beside the layout',
    'lm.temple': 'Rameshwaram temple', 'lm.temple.s': 'Ancient temple', 'lm.temple.d': 'About 1 km',
    'lm.rtpp': 'Rayalaseema Thermal Power Station', 'lm.rtpp.s': 'RTPP', 'lm.jsw': 'JSW Steel Plant', 'lm.jsw.s': 'Steel plant',
    'n.town': 'In town', 'n.park': 'Gandhi Municipal Park', 'n.park.s': 'Park', 'n.post': 'Head Post Office, Proddatur', 'n.post.s': 'Post office',
    'n.go': 'Getting around', 'n.rail': 'Proddatur railway station', 'n.rail.s': 'Railway station', 'n.bus': 'APSRTC bus station, Proddatur', 'n.bus.s': 'Bus station',
    'n.air': 'Kadapa airport', 'n.air.s': 'Airport', km: ({ n }) => `${n} km`,
    title: 'Mythri Enclave · Live plot model · Prudhvi Raj Infra Developers',
  },
  te: {
    stage: 'Mythri Enclave లేఅవుట్ 3D మోడల్', hint: 'మోడల్ తిప్పడానికి లాగండి, జూమ్ కోసం పించ్ లేదా స్క్రోల్ చేయండి. కీబోర్డ్‌తో ప్లాట్ ఎంచుకోవడానికి ప్లాట్ లిస్ట్ వాడండి.',
    road: 'RTPP-ప్రొద్దుటూరు రోడ్', town: 'రామేశ్వరం, ప్రొద్దుటూరు', modebar: 'వ్యూ ఎంచుకోండి', 'm.model': ' మోడల్',
    views: 'కెమెరా వ్యూలు', 'v.overview': 'మొత్తం సైట్', 'v.arch': 'ఎంట్రన్స్', 'v.tour': 'టూర్', compass: 'కంపాస్',
    panel: 'ప్లాట్లు, అమెనిటీస్, దగ్గర్లో ఉన్నవి', grab: 'ప్లాట్ లిస్ట్ చూపించు లేదా దాచు',
    'c.available': 'అందుబాటులో', 'c.sold': 'అమ్ముడైనవి', 'c.hold': 'హోల్డ్‌లో',
    'tz.site.aria': 'అన్ని అమెనిటీస్ చూడండి', 'tz.site': '8 సౌకర్యాలు ›', 'tz.near.aria': 'దగ్గర్లో ఉన్న ముఖ్యమైన ప్రదేశాలు చూడండి', 'tz.near': '4 ప్రదేశాలు ›',
    'tab.plots': 'ప్లాట్లు', 'tab.site': 'అమెనిటీస్', 'tab.near': 'దగ్గర్లో', find: 'ప్లాట్ వెతకండి', search: 'ప్లాట్ నంబర్ వెతకండి',
    'f.size': 'సైజు', 'f.facing': 'ఫేసింగ్', 'band.s': '5 సెంట్ల లోపు', 'band.m': '5 నుండి 7 సెంట్లు', 'band.l': '7 సెంట్లు, ఆ పైన',
    'f.avail': 'అందుబాటులో ఉన్నవే', 'f.clear': 'క్లియర్', filters: 'ఫిల్టర్',
    'face.North': 'ఉత్తరం', 'face.South': 'దక్షిణం', 'face.East': 'తూర్పు', 'face.West': 'పడమర', 'face.Corner': 'కార్నర్', 'face.North-East': 'ఈశాన్యం', 'face.South-East': 'ఆగ్నేయం', 'face.South-West': 'నైరుతి', 'face.North-West': 'వాయువ్యం',
    promise: 'ముందు మేము కట్టి చూపిస్తాం, తర్వాతే అమ్ముతాం. నిర్ణయం తీసుకునే ముందు రోడ్ల మీద నడిచి, డ్రైనేజ్ చూసుకోండి.',
    infra: 'ఇన్‌ఫ్రాస్ట్రక్చర్', dir: 'సైట్‌కి దారి', 'dir.sub': 'గూగుల్ మ్యాప్స్‌లో ఓపెన్ అవుతుంది',
    'near.note': 'దూరాలు లేఅవుట్ గేట్ నుండి రోడ్డు మీద, సుమారుగా. ఫ్లైఓవర్, గుడి, JSW స్టీల్ ప్లాంట్ దూరాలు PRID చెప్పినవి.',
    talk: 'మాతో మాట్లాడండి', vinod: 'వినోద్ రెడ్డి', vishal: 'విశాల్ రెడ్డి',
    'foot.note': 'ఇక్కడ చూపిన ప్లాట్ స్టేటస్ సుమారుగా మాత్రమే. మా టీమ్‌తో ఒకసారి కన్ఫర్మ్ చేసుకోండి. ధర అడిగితే చెప్తాం.',
    'fps.msg': '3D మోడల్ సరిగ్గా నడవట్లేదు.', 'fps.link': '2D మోడల్ ఓపెన్ చేయండి', 'fps.keep': '3D నే ఉంచు', 'fps.dismiss': 'మూసేయండి',
    'fps.device': 'ఈ డివైస్‌లో', 'fps.phone': 'ఈ ఫోన్‌లో',
    'ld.loc': 'RTPP-ప్రొద్దుటూరు రోడ్, రామేశ్వరం, ప్రొద్దుటూరు', 'ld.prep': 'మోడల్ రెడీ చేస్తున్నాం', 'ld.read': 'లేఅవుట్ చదువుతున్నాం', 'ld.type': 'అక్షరాలు సెట్ చేస్తున్నాం',
    'ld.build': 'ప్లాట్లు, రోడ్లు, వాల్ కడుతున్నాం', 'ld.env': 'చుట్టుపక్కల పెడుతున్నాం', 'ld.glb': 'సైట్ మోడల్ లోడ్ అవుతోంది', 'ld.light': 'సైట్‌కి వెలుతురు పెడుతున్నాం', 'ld.ready': 'రెడీ',
    nogl: 'ఈ డివైస్‌లో 3D మోడల్ రాదు.', 'nogl.link': '2D ప్లాన్ ఓపెన్ చేయండి',
    'st.available': 'అందుబాటులో ఉంది', 'st.hold': 'హోల్డ్‌లో ఉంది', 'st.sold': 'అమ్ముడైంది', 'st.line.hold': 'ఒకరి కోసం హోల్డ్‌లో ఉంది. మళ్ళీ ఖాళీ అయితే చెప్పమని అడగండి.',
    'wa.btn': 'వాట్సాప్‌లో అడగండి', 'wa.plotBtn': ({ no }) => `ప్లాట్ ${no} గురించి అడగండి`,
    'wa.plot': ({ no }) => `నమస్తే, ప్రొద్దుటూరులోని Mythri Enclave లో ప్లాట్ ${no} గురించి తెలుసుకోవాలి. రేటు, వివరాలు పంపండి.`,
    'wa.gen': 'నమస్తే, ప్రొద్దుటూరులోని Mythri Enclave లో ప్లాట్ల గురించి తెలుసుకోవాలి. ఏ ప్లాట్లు ఉన్నాయి, రేటు ఎంత, చెప్పండి.',
    plot: ({ no }) => `ప్లాట్ ${no}`, cents: ({ c }) => `${c} సెంట్లు`, sqyd: ({ n }) => `${n} గజాలు`, sqft: ({ n }) => `${n} స్క్వేర్ ఫీట్`,
    noPlot: ({ no }) => `ఈ ప్లాన్‌లో ప్లాట్ ${no} లేదు. నంబర్ చూసి మళ్ళీ టైప్ చేయండి.`,
    updated: ({ t }) => `${t} కి అప్‌డేట్`, lastSaved: 'చివరిగా సేవ్ చేసిన ప్లాన్',
    feedmsg: ({ wa }) => `చివరిగా సేవ్ చేసిన ప్లాన్ చూపిస్తున్నాం. లేటెస్ట్ స్టేటస్ కోసం <a href="${wa}" target="_blank" rel="noopener">వాట్సాప్‌లో</a> అడగండి.`,
    choose: 'లిస్ట్ నుండి ఒక ప్లాట్ ఎంచుకోండి, లేదా మోడల్ మీద ప్లాట్ నొక్కండి.',
    'cap.day': ({ t }) => `ఈరోజు ఉదయం ${t} ఎండ ప్రకారం నీడలు`, 'cap.eve': ({ t }) => `సాయంత్రం వెలుతురు, ${t} · స్ట్రీట్ లైట్లు ఆన్`,
    'tour.arrival': 'స్వాగతం', 'tour.where': 'Mythri Enclave · రామేశ్వరం, ప్రొద్దుటూరు', 'tour.ent': 'ఎంట్రన్స్', 'tour.arch': 'గ్రాండ్ ఎంట్రన్స్ ఆర్చ్',
    'tour.inside': 'లోపల', 'tour.roads': '30 అడుగుల సీసీ రోడ్లు · అవెన్యూ ప్లాంటేషన్', 'tour.built': 'ముందే కట్టాం', 'tour.builtSub': 'కాంపౌండ్ వాల్ · సోలార్ ఫెన్సింగ్ · స్ట్రీట్ లైట్లు',
    'tour.yours': 'మీ ప్లాట్',
    match: ({ n, na }) => `${n} ${n === 1 ? 'ప్లాట్ సరిపోయింది' : 'ప్లాట్లు సరిపోయాయి'} · ${na} ఇప్పుడు అందుబాటులో`,
    noMatch: ({ wa }) => `ఇప్పుడు ఏ ప్లాట్ సరిపోలేదు. వేరే సైజు లేదా ఫేసింగ్ చూడండి, లేదా <a href="${wa}" target="_blank" rel="noopener">వాట్సాప్‌లో</a> అడగండి.`,
    'facing.check': 'ఫేసింగ్ అడిగితే చెప్తాం', 'facing.check.short': 'ఫేసింగ్ అడిగితే చెప్తాం', twoRoads: 'రెండు రోడ్లు', corner: 'కార్నర్',
    listAria: ({ no, c, st }) => `ప్లాట్ ${no}, ${c} సెంట్లు, ${st}`,
    close: 'ప్లాట్ కార్డ్ మూసేయండి', simBtn: 'ఇలాంటి ప్లాట్లు చూడండి', simLead: 'ఇదే సైజులో అందుబాటులో ఉన్న ప్లాట్లు, దగ్గరివి ముందు:',
    call: 'కాల్', share: 'షేర్', area: 'సైజు', facing: 'ఫేసింగ్', price: 'ధర', onReq: 'అడిగితే చెప్తాం',
    fnote: 'ఫేసింగ్ లేఅవుట్ ప్లాన్ ప్రకారం ఇచ్చాం. మా టీమ్‌తో ఒకసారి కన్ఫర్మ్ చేసుకోండి.',
    copied: ({ no }) => `లింక్ కాపీ అయింది. ఇది ప్లాట్ ${no} దగ్గర ఓపెన్ అవుతుంది.`, shareTitle: ({ no }) => `ప్లాట్ ${no} · Mythri Enclave`, shareText: ({ no }) => `ప్రొద్దుటూరు Mythri Enclave లో ప్లాట్ ${no}`,
    landmarks: 'ముఖ్యమైన ప్రదేశాలు', planAria: 'Mythri Enclave సైట్ ప్లాన్, ప్రతి ప్లాట్ స్టేటస్‌తో', zin: 'జూమ్ ఇన్', zout: 'జూమ్ అవుట్', fit: 'మొత్తం సైట్ చూపించు', fitT: 'మొత్తం సైట్', northArrow: 'ఉత్తరం దిక్కు',
    entrance: 'ఎంట్రన్స్', 'env.To Proddatur': 'ప్రొద్దుటూరు వైపు', 'env.To RTPP': 'RTPP వైపు',
    'i.road': 'సీసీ రోడ్లు', 'i.road.s': 'లేఅవుట్ లోపల 30 అడుగుల రోడ్లు', 'i.drain': 'అండర్‌గ్రౌండ్ డ్రైనేజ్', 'i.bolt': 'కరెంట్', 'i.drop': 'వాటర్ సప్లై',
    'i.arch': 'గ్రాండ్ ఎంట్రన్స్ ఆర్చ్', 'i.arch.s': 'RTPP-ప్రొద్దుటూరు రోడ్ మీద గేట్ దగ్గర', 'i.wall': 'కాంపౌండ్ వాల్', 'i.wall.s': 'లేఅవుట్ చుట్టూ',
    'i.solar': 'సోలార్ ఫెన్సింగ్', 'i.tree': 'అవెన్యూ ప్లాంటేషన్', 'i.tree.s': 'రోడ్ల పక్కన చెట్లు',
    'lm.fly': 'కొత్త RTPP ఫ్లైఓవర్', 'lm.fly.s': 'సిగ్నల్ లేకుండా రాకపోకలు', 'lm.fly.d': 'లేఅవుట్ పక్కనే',
    'lm.temple': 'రామేశ్వరం గుడి', 'lm.temple.s': 'పురాతన గుడి', 'lm.temple.d': 'సుమారు 1 కి.మీ.',
    'lm.rtpp': 'రాయలసీమ థర్మల్ పవర్ స్టేషన్', 'lm.rtpp.s': 'RTPP', 'lm.jsw': 'JSW స్టీల్ ప్లాంట్', 'lm.jsw.s': 'స్టీల్ ప్లాంట్',
    'n.town': 'టౌన్‌లో', 'n.park': 'గాంధీ మున్సిపల్ పార్క్', 'n.park.s': 'పార్క్', 'n.post': 'హెడ్ పోస్టాఫీస్, ప్రొద్దుటూరు', 'n.post.s': 'పోస్టాఫీస్',
    'n.go': 'రాకపోకలు', 'n.rail': 'ప్రొద్దుటూరు రైల్వే స్టేషన్', 'n.rail.s': 'రైల్వే స్టేషన్', 'n.bus': 'APSRTC బస్టాండ్, ప్రొద్దుటూరు', 'n.bus.s': 'బస్టాండ్',
    'n.air': 'కడప ఎయిర్‌పోర్ట్', 'n.air.s': 'ఎయిర్‌పోర్ట్', km: ({ n }) => `${n} కి.మీ.`,
    title: 'Mythri Enclave · మైత్రి ఎన్‌క్లేవ్ · లైవ్ ప్లాట్ మోడల్',
  },
};
let LANG = document.documentElement.lang === 'te' ? 'te' : 'en';
function tl(k, vars) { const v = DICT[LANG][k] ?? DICT.en[k]; return typeof v === 'function' ? v(vars || {}) : (v ?? k); }
const stLabel = s => tl('st.' + s), cnt = c => tl('cents', { c: cents(c) });
function applyStatic() {
  document.documentElement.lang = LANG; document.title = tl('title');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tl(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', tl(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-ph]').forEach(el => el.setAttribute('placeholder', tl(el.dataset.i18nPh)));
  document.querySelectorAll('[data-i18n-title]').forEach(el => el.setAttribute('title', tl(el.dataset.i18nTitle)));
  document.querySelectorAll('#lang [data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
}
function setLang(l) {
  if (!DICT[l] || l === LANG) return;
  LANG = l; try { localStorage.setItem('prid.lang', l); } catch (e) { }
  setParam('lang', null);
  const pn = $('#panel'), st = pn ? pn.scrollTop : 0;
  applyStatic();
  if (!plots.length) return;            // still loading: the rest renders in the chosen language
  counts(); applyFilters(); renderCard(); updateEnquire(); liveLine(); renderInfo(); caption();
  if (P2.built) planApply();
  if (pn && !S.sel) pn.scrollTop = st;
  document.fonts.ready.then(() => { resize(); if (P2.built) planApply(); });
  req();
}

const sqyd = c => Math.round(c * 48.4).toLocaleString('en-IN'), sqft = c => Math.round(c * 435.6).toLocaleString('en-IN');
const LAT = FRAME.SITE_LAT ?? 14.732, LON = FRAME.SITE_LON ?? 78.523;   // site, from frame.js
// Site anchors in RAW mythri.json pixels; everything else (north, sun, compass, presets, arch side) is derived at runtime via frame.js.
const MAIN_ROAD_PX = FRAME.MAIN_ROAD_EDGE || [[303, 1585], [30, 1180]];   // boundary edge on the RTPP–Proddatur road (plots 1–6A, arch). Owned by frame.js.
const GATE_PX = [176, 1318];                      // gate / avenue mouth
const ROAD_W = 9.144;                      // 30 ft
const Y_ROAD = 0, Y_PLINTH = 0.08, Y_PLOT = 0.15, Y_KERB = 0.165, GAP = 0.04, LIFT = 0.25;
const BANDS = { s: 'Under 5 cents', m: '5 to 7 cents', l: '7 cents and above' };

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const qs = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const isDesk = () => innerWidth >= 900;
const tier = (coarse || Math.min(screen.width, screen.height) < 600 || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency || 8) <= 4) ? 'low' : 'high';
const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const cents = c => (Math.round(c * 100) / 100).toFixed(2);
const band = c => c < 5 ? 's' : c < 7 ? 'm' : 'l';
const natKey = no => { const m = /^(\d+)(.*)$/.exec(no); return m ? +m[1] * 10 + (m[2] ? 1 : 0) : 99999; };

/* ================= loader ================= */
function progress(p, step) { $('#bar').style.width = Math.round(p * 100) + '%'; if (step) $('#ldStep').textContent = step; }
function showNoGL() {
  const n = $('#nogl'); n.hidden = false; $('#loader').classList.add('out');
  const plot = qs.get('plot'); if (plot) $('#noglLink').href = PLAN2D + '?plot=' + encodeURIComponent(plot);
}
function hasGL2() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } }

/* ================= 2D geometry ================= */
const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p.x * q.y - q.x * p.y; } return a / 2; };
function centroid(P) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], k = p.x * q.y - q.x * p.y; a += k; cx += (p.x + q.x) * k; cy += (p.y + q.y) * k; }
  a /= 2; return Math.abs(a) < 1e-6 ? { x: P[0].x, y: P[0].y } : { x: cx / (6 * a), y: cy / (6 * a) };
}
function clean(P) {
  const out = [];
  for (const p of P) { const l = out[out.length - 1]; if (!l || Math.hypot(p.x - l.x, p.y - l.y) > 0.15) out.push(p); }
  if (out.length > 3 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) < 0.15) out.pop();
  return out;
}
function inset(P, d) {
  const n = P.length, s = Math.sign(area(P)) || 1, L = [], out = [];
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n]; let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const nx = -dy * s, ny = dx * s; L.push({ px: a.x + nx * d, py: a.y + ny * d, dx, dy, nx, ny });
  }
  for (let i = 0; i < n; i++) {
    const l1 = L[(i - 1 + n) % n], l2 = L[i], cr = l1.dx * l2.dy - l1.dy * l2.dx; let x, y;
    if (Math.abs(cr) < 1e-3) { x = P[i].x + l2.nx * d; y = P[i].y + l2.ny * d; }
    else { const t = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / cr; x = l1.px + l1.dx * t; y = l1.py + l1.dy * t; }
    const mx = x - P[i].x, my = y - P[i].y, ml = Math.hypot(mx, my), lim = Math.abs(d) * 3;
    if (ml > lim) { x = P[i].x + mx / ml * lim; y = P[i].y + my / ml * lim; }
    out.push({ x, y });
  }
  return out;
}
function inPoly(p, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy; let t = l ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l : 0; t = clamp(t, 0, 1);
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}
const polyDist = (p, P) => { let m = Infinity; for (let i = 0; i < P.length; i++) m = Math.min(m, segDist(p, P[i], P[(i + 1) % P.length])); return m; };
const outwardN = (P, i) => { const s = Math.sign(area(P)) || 1, a = P[i], b = P[(i + 1) % P.length]; let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1; return { x: dy / l * s, y: -dx / l * s }; };

/* ================= geometry builder ================= */
class GB {
  constructor(extra = []) { this.p = []; this.n = []; this.uv = []; this.c = []; this.ex = Object.fromEntries(extra.map(k => [k, []])); }
  v(V, n) {
    this.p.push(V.p[0], V.p[1], V.p[2]); this.n.push(n[0], n[1], n[2]); this.uv.push(V.uv ? V.uv[0] : 0, V.uv ? V.uv[1] : 0);
    const c = V.c || [1, 1, 1]; this.c.push(c[0], c[1], c[2]);
    for (const k in this.ex) this.ex[k].push(V.a ? (V.a[k] ?? 0) : 0);
  }
  tri(a, b, c, n) {
    const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2], vx = c.p[0] - a.p[0], vy = c.p[1] - a.p[1], vz = c.p[2] - a.p[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const t = b; b = c; c = t; }
    this.v(a, n); this.v(b, n); this.v(c, n);
  }
  quad(a, b, c, d, n) { this.tri(a, b, c, n); this.tri(a, c, d, n); }
  get count() { return this.p.length / 3; }
  geom() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    for (const k in this.ex) g.setAttribute(k, new THREE.Float32BufferAttribute(this.ex[k], 1));
    g.computeBoundingSphere(); return g;
  }
}
const UP = [0, 1, 0];
function topFace(gb, P, y, uvf, extra, col) {
  const tris = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.x, p.y)), []);
  const V = P.map(p => ({ p: [p.x, y, p.y], uv: uvf(p), a: extra, c: col }));
  for (const [i, j, k] of tris) gb.tri(V[i], V[j], V[k], UP);
}
function sideFaces(gb, P, y0, y1, uvScale, extraTop, extraBot, col) {
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], n = outwardN(P, i), L = Math.hypot(b.x - a.x, b.y - a.y);
    const N = [n.x, 0, n.y];
    gb.quad({ p: [a.x, y0, a.y], uv: [0, y0 * uvScale], a: extraBot, c: col }, { p: [b.x, y0, b.y], uv: [L * uvScale, y0 * uvScale], a: extraBot, c: col },
      { p: [b.x, y1, b.y], uv: [L * uvScale, y1 * uvScale], a: extraTop, c: col }, { p: [a.x, y1, a.y], uv: [0, y1 * uvScale], a: extraTop, c: col }, N);
  }
}

/* ================= procedural textures ================= */
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function noiseCanvas(size, base, amp, low, seed, extra) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const img = g.createImageData(size, size), d = img.data, r = rng(seed), G = 8, grid = Array.from({ length: G * G }, () => r() - .5);
  const s = (i, j) => grid[(j % G) * G + (i % G)];
  for (let y = 0; y < size; y++) {
    const gy = y / size * G, y0 = Math.floor(gy), fy = gy - y0;
    for (let x = 0; x < size; x++) {
      const gx = x / size * G, x0 = Math.floor(gx), fx = gx - x0;
      const lf = (s(x0, y0) * (1 - fx) + s(x0 + 1, y0) * fx) * (1 - fy) + (s(x0, y0 + 1) * (1 - fx) + s(x0 + 1, y0 + 1) * fx) * fy;
      const v = base + (r() - .5) * amp + lf * low, k = (y * size + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0); if (extra) extra(g, size, r); return c;
}
let maxAniso = 4;
function tex(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeTextures() {
  const T = {};
  T.concrete = tex(noiseCanvas(512, 236, 22, 16, 7, (g, S, r) => {
    for (let i = 0; i < 1400; i++) { const v = 150 + r() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v},${.25 + r() * .35})`; g.fillRect(r() * S, r() * S, 1 + r() * 1.6, 1 + r() * 1.6); }
    g.fillStyle = 'rgba(95,92,86,.85)'; g.fillRect(0, 0, S, 3); g.fillRect(0, 0, 3, S);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 3, S, 1); g.fillRect(3, 0, 1, S);
  }));
  T.soil = tex(noiseCanvas(256, 238, 30, 26, 11, (g, S, r) => {
    for (let i = 0; i < 900; i++) { const v = 170 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(r() * S, r() * S, .5 + r() * 1.2, 0, 7); g.fill(); }
  }));
  T.gravel = tex(noiseCanvas(256, 222, 40, 14, 23, (g, S, r) => {
    for (let i = 0; i < 2600; i++) { const v = 150 + r() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(r() * S, r() * S, .7 + r() * 1.5, 0, 7); g.fill(); }
  }));
  T.plaster = tex(noiseCanvas(256, 242, 12, 14, 31));
  const grad = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); return t; };
  T.radial = grad(128, 128, (g) => { const G = g.createRadialGradient(64, 64, 0, 64, 64, 64); G.addColorStop(0, '#fff'); G.addColorStop(.45, '#9a9a9a'); G.addColorStop(1, '#000'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); });
  T.strip = grad(128, 4, (g) => { const G = g.createLinearGradient(0, 0, 128, 0); G.addColorStop(0, '#fff'); G.addColorStop(.35, '#7a7a7a'); G.addColorStop(1, '#000'); g.fillStyle = G; g.fillRect(0, 0, 128, 4); });
  T.plate = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 3; g.strokeRect(9, 9, 238, 110); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; })();
  return T;
}
const GLYPHS = '0123456789A';
function glyphAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.font = '600 100px "Anek Latin", system-ui, sans-serif'; g.textBaseline = 'alphabetic';
  const adv = {};
  [...GLYPHS].forEach((ch, i) => { g.fillText(ch, i * 128 + 6, 99); adv[ch] = (g.measureText(ch).width + 7) / 128; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex: t, adv };
}

/* ================= sun ================= */
function sunAt(date) {
  const rad = Math.PI / 180, d = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const g = (357.529 + .98560028 * d) * rad, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24, H = (gmst * 15 + LON) * rad - ra, lat = LAT * rad;
  const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(H));
  return { az: ((az / rad) % 360 + 360) % 360, el: el / rad };
}
function istDate(h, m) { const n = new Date(Date.now() + 5.5 * 3600e3); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), h, m) - 5.5 * 3600e3); }
function computeSuns() {
  const morning = { ...sunAt(istDate(8, 15)), label: '8:15 am' };
  let ev = { az: 262, el: 10, label: 'evening' };
  for (let mins = 15 * 60; mins < 19 * 60; mins += 5) { const s = sunAt(istDate(mins / 60 | 0, mins % 60)); if (s.el <= 10) { const h = mins / 60 | 0, mm = mins % 60; ev = { ...s, label: `${h - 12}:${String(mm).padStart(2, '0')} pm` }; break; } }
  return { day: morning, evening: ev };
}
const compassWord = az => ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'][Math.round(az / 22.5) % 16];

/* ================= state ================= */
const S = {
  palId: PALETTES.some(p => p.id === qs.get('palette')) ? qs.get('palette') : 'daylight',
  mode: qs.get('mode') === 'evening' ? 'evening' : 'day',
  status: {}, sel: null, filt: { band: new Set(), face: new Set(), avail: false, q: '' },
  liveAt: null, liveOk: false,
};
let pal, renderer, scene, camera, controls, T, ATLAS, F, SITE, plots = [], byNo = {}, MAT = {}, OBJ = {}, env = null, landmarks = [], suns;
let needs = true; const req = () => { needs = true; };

/* ================= boot ================= */
// boot() is called at the end of the module (after every const is initialised)

async function boot() {
  if (!hasGL2()) { showNoGL(); return; }
  progress(.08, tl('ld.prep'));
  const glbP = GLB_URL ? fetchGLB(GLB_URL) : Promise.resolve(null);
  const heroP = fetch('./assets/hero-cameras.json').then(r => r.ok ? r.json() : null).catch(() => null);
  const fontP = Promise.race([Promise.all([document.fonts.load('600 100px "Anek Latin"'), document.fonts.load('500 14px "Anek Latin"')]), new Promise(r => setTimeout(r, 2500))]);
  const dataP = Promise.all([fetch('../data/mythri.json').then(r => r.json()), fetch('../data/facing.json').then(r => r.json())]);
  const liveP = loadLive();
  const [M, FACE] = await dataP; progress(.35, tl('ld.read'));
  await fontP; progress(.5, tl('ld.type'));
  await Promise.race([liveP, new Promise(r => setTimeout(r, 2200))]);
  progress(.62, tl('ld.build'));
  initRenderer();
  T = makeTextures(); ATLAS = glyphAtlas(); suns = computeSuns();
  buildData(M, FACE);
  buildScene();
  pal = resolvePalette(S.palId, S.mode); applyPalette(true);
  const glbMounted = glbP.then(g => { if (g) mountGLB(g); });
  progress(.74, tl('ld.env'));
  await Promise.race([loadEnvironment(), wait(5000)]);
  progress(.84, tl('ld.glb'));
  if (pal.id === 'daylight') await Promise.race([glbMounted, wait(12000)]);
  HERO = await Promise.race([heroP, wait(1500)]);
  progress(.94, tl('ld.light'));
  initUI(); initControls();
  const deep = qs.get('plot'), est = reduced ? null : heroPose('establishing');
  setView('overview', true);
  if (est) placeCamera(est);
  renderer.compile(scene, camera);
  frame(); renderNow();
  progress(1, tl('ld.ready')); if (navigator.webdriver) console.log('ready at', Math.round(performance.now()));
  const L = $('#loader'), slow = L.classList.contains('has-photo');
  setTimeout(() => L.classList.add('out'), 180);
  fpsArm(2000 + (slow ? 1500 : 900));   // count only after 2 s of steady rendering past the reveal
  setTimeout(() => { L.style.display = 'none'; }, slow ? 1500 : 900);
  const hold = est ? 1500 : 700;
  if (deep) { const no = byNo[deep.toUpperCase()] ? deep.toUpperCase() : deep; if (byNo[no]) setTimeout(() => select(no, { fly: true, dur: est ? 2600 : 950 }), hold); else { msg(tl('noPlot', { no: deep })); if (est) setTimeout(() => flyTo(viewPose('overview'), 2600), hold); } }
  else if (qs.get('view') === 'arrival') setTimeout(startTour, hold + 200);
  else if (est) setTimeout(() => { if (!tween && !tour && !S.sel) flyTo(viewPose('overview'), 2800); }, hold);
  if (qs.get('view') !== '3d' && qs.get('view') !== 'arrival') setMode('plan');   // the 2D model opens first
  else document.querySelectorAll('#modebar [data-m]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === '3d')));
  setInterval(loadLive, 10000);
  requestAnimationFrame(loop);
  if (HERO && HERO.avenue) setTimeout(() => { new Image().src = './assets/' + HERO.avenue.file; }, 2500);
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ================= live statuses ================= */
const norm = s => { s = String(s || '').toLowerCase(); return s === 'sold' ? 'sold' : (s === 'blocked' || s === 'hold' || s === 'on hold' || s === 'onhold') ? 'hold' : 'available'; };
async function getJSON(url, ms) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { cache: 'no-store', signal: ac.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}
async function loadLive() {
  let data, ok = true;
  try { data = await getJSON(FEED, 5000); } catch (e) { ok = false; try { data = await getJSON(FALLBACK, 4000); } catch (e2) { data = null; } }
  if (!data) return;
  const next = {}; for (const p of data.plots || []) next[String(p.no).toUpperCase()] = norm(p.status);
  S.liveOk = ok; S.liveAt = new Date();
  const changed = JSON.stringify(next) !== JSON.stringify(S.statusRaw || {});
  S.statusRaw = next;
  if (plots.length && changed) { for (const p of plots) p.status = next[p.no.toUpperCase()] || 'available'; onStatusChange(); }
  liveLine();
}
function liveLine() {
  const el = $('#live'); if (!el || !S.liveAt) return;
  const tm = S.liveAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase();
  el.textContent = S.liveOk ? tl('updated', { t: tm }) : tl('lastSaved');
  el.classList.toggle('stale', !S.liveOk);
  let fm = $('#feedmsg');
  if (!S.liveOk) { if (!fm) { fm = document.createElement('p'); fm.id = 'feedmsg'; fm.className = 'qmsg'; fm.style.cssText = 'padding:0 16px 6px;color:var(--muted)'; $('.counts').after(fm); } fm.innerHTML = tl('feedmsg', { wa: waLink(MSG.gen()) }); }
  else if (fm) fm.remove();
}

/* ================= data → world ================= */
function buildData(M, FACE) {
  F = makeFrame(M.boundary);
  const W = p => { const w = F.toWorld(p); return { x: w.x, y: w.z }; };
  const B = clean(M.boundary.map(W)), I = clean(M.inner.map(W)), blocks = M.blocks.map(b => clean(b.pts.map(W)));
  const inRoad = p => inPoly(p, I) && !blocks.some(b => inPoly(p, b));
  const clearance = p => { let m = Infinity; for (const b of blocks) { if (inPoly(p, b)) return 0; m = Math.min(m, polyDist(p, b)); } return m; };
  // avenue: best straight line from the gate point westwards
  const G = W(GATE_PX), C0 = centroid(B);
  const base = Math.atan2(C0.y - G.y, C0.x - G.x);
  let best = null;
  for (let da = -16; da <= 16; da += .5) {
    const a = base + da * Math.PI / 180, d = { x: Math.cos(a), y: Math.sin(a) }, pp = { x: -d.y, y: d.x };
    for (let off = -4; off <= 4; off += 2) {
      const o = { x: G.x + pp.x * off, y: G.y + pp.y * off }; let mn = Infinity, sum = 0, n = 0;
      for (let t = 18; t < 330; t += 4) { const p = { x: o.x + d.x * t, y: o.y + d.y * t }; if (!inPoly(p, I)) break; const c = clearance(p); mn = Math.min(mn, c); sum += c; n++; }
      if (n < 40) continue;
      const score = mn * 10 + sum / n + n * .02;
      if (!best || score > best.score) best = { score, o, d, len: n * 4 + 18 };
    }
  }
  const aW = best.d, perp = { x: -aW.y, y: aW.x };
  // main-road edge = boundary edge matching MAIN_ROAD_PX (fallback: nearest edge to the gate)
  const R0 = W(MAIN_ROAD_PX[0]), R1 = W(MAIN_ROAD_PX[1]); let ei = 0, ed = Infinity;
  for (let i = 0; i < B.length; i++) { const a = B[i], b = B[(i + 1) % B.length], dd = Math.min(Math.hypot(a.x - R0.x, a.y - R0.y) + Math.hypot(b.x - R1.x, b.y - R1.y), Math.hypot(a.x - R1.x, a.y - R1.y) + Math.hypot(b.x - R0.x, b.y - R0.y)); if (dd < ed) { ed = dd; ei = i; } }
  if (ed > 20) { ed = Infinity; for (let i = 0; i < B.length; i++) { const dd = segDist(G, B[i], B[(i + 1) % B.length]); if (dd < ed) { ed = dd; ei = i; } } }
  const e0 = B[ei], e1 = B[(ei + 1) % B.length];
  const eDir = (() => { const dx = e1.x - e0.x, dy = e1.y - e0.y, l = Math.hypot(dx, dy); return { x: dx / l, y: dy / l, L: l }; })();
  const cr = aW.x * eDir.y - aW.y * eDir.x, tt = ((e0.x - best.o.x) * eDir.y - (e0.y - best.o.y) * eDir.x) / cr;
  const A = { x: best.o.x + aW.x * tt, y: best.o.y + aW.y * tt };          // arch centre on the wall line
  const nOut = outwardN(B, ei);
  const aT = (A.x - e0.x) * eDir.x + (A.y - e0.y) * eDir.y;               // arch position along the edge
  const C = centroid(B);
  SITE = { W, B, I, blocks, inRoad, clearance, aW, perp, A, nOut, eDir, ei, aT, C, G };

  for (const p of M.plots) {
    const no = String(p.no).toUpperCase(), poly = clean(p.pts.map(W));
    const fx = (FACE.plots || {})[p.no] || {};
    // road-facing edge = longest edge whose outside is road
    let front = -1, fl = 0;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], n = outwardN(poly, i), l = Math.hypot(b.x - a.x, b.y - a.y);
      const m = { x: (a.x + b.x) / 2 + n.x * 2.2, y: (a.y + b.y) / 2 + n.y * 2.2 };
      if (l > 2 && inRoad(m) && l > fl) { fl = l; front = i; }
    });
    if (front < 0) poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b.x - a.x, b.y - a.y); if (l > fl) { fl = l; front = i; } });
    const fa = poly[front], fb = poly[(front + 1) % poly.length], n = outwardN(poly, front);
    const u = { x: (fb.x - fa.x) / fl, y: (fb.y - fa.y) / fl };
    const c = centroid(poly);
    const bearing = ((Math.atan2(n.x, -n.y) * 180 / Math.PI) + 360) % 360;
    const rec = {
      i: plots.length, no, cents: p.cents, poly, c, u, n, fa, fb, bearing,
      facing: fx.facing || 'check', corner: !!fx.corner, band: band(p.cents),
      status: (S.statusRaw || {})[no] || 'available', dim: 0, lift: 0,
    };
    plots.push(rec); byNo[no] = rec;
  }
  plots.sort((a, b) => natKey(a.no) - natKey(b.no)); plots.forEach((p, i) => p.i = i);
}

/* ================= renderer / scene ================= */
function initRenderer() {
  const canvas = $('#c');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, tier === 'low' ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.5, 9000);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); showNoGL(); });
  new ResizeObserver(resize).observe($('#stage')); resize();
}
function resize() {
  const st = $('#stage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h || !renderer) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; if (!tween && !tour) camera.fov = baseFov(); camera.updateProjectionMatrix();
  const b = $('#brand'); if (b && isDesk()) document.documentElement.style.setProperty('--brandH', b.offsetHeight + 'px');
  req();
}

const std = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, ...o });
function addMesh(geom, mat, { cast = false, receive = true, group = null, name } = {}) {
  const m = new THREE.Mesh(geom, mat); m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false; m.updateMatrix(); if (name) m.name = name;
  (group || scene).add(m); return m;
}

function buildScene() {
  const { B, I, blocks, aW, perp, A, nOut, eDir, ei, aT, inRoad, clearance } = SITE;
  OBJ.static = new THREE.Group(); OBJ.static.name = 'site-static'; scene.add(OBJ.static);
  const SG = OBJ.static;
  const ruv = p => [(p.x * aW.x + p.y * aW.y) / 4.572, (p.x * perp.x + p.y * perp.y) / 4.572];

  /* sky dome + fog + lights */
  MAT.sky = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: 'uniform vec3 top, horizon, bottom; varying vec3 vD; void main(){ float h = vD.y; vec3 c = h > 0. ? mix(horizon, top, pow(clamp(h,0.,1.), .62)) : mix(horizon, bottom, clamp(-h*14.,0.,1.)); gl_FragColor = vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  OBJ.sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16), MAT.sky); OBJ.sky.frustumCulled = false; OBJ.sky.renderOrder = -1; scene.add(OBJ.sky);
  scene.fog = new THREE.Fog(0xffffff, 400, 2600);
  OBJ.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(OBJ.hemi);
  const sun = OBJ.sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; const sm = tier === 'low' ? 2048 : 4096; sun.shadow.mapSize.set(Math.min(sm, renderer.capabilities.maxTextureSize), Math.min(sm, renderer.capabilities.maxTextureSize));
  const sc = sun.shadow.camera; sc.left = -215; sc.right = 215; sc.top = 215; sc.bottom = -215; sc.near = 10; sc.far = 1400;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  /* placeholder surroundings (env.js replaces) */
  MAT.ground = std({ color: 0xffffff, roughness: 1 });
  OBJ.ground = addMesh(new THREE.CircleGeometry(4200, 72).rotateX(-Math.PI / 2).translate(0, -0.06, 0), MAT.ground);
  MAT.pdtr = std({ color: 0x777777, roughness: .95 });
  {
    const gb = new GB(), c0 = { x: A.x + nOut.x * 9.5, y: A.y + nOut.y * 9.5 }, L = 420, w = 6;
    const P = [-1, 1].flatMap(s => [-1, 1].map(k => ({ x: c0.x + eDir.x * L * s + nOut.x * w * k, y: c0.y + eDir.y * L * s + nOut.y * w * k })));
    topFace(gb, [P[0], P[1], P[3], P[2]], -0.03, p => [p.x / 6, p.y / 6]);
    OBJ.pdtr = addMesh(gb.geom(), MAT.pdtr, { name: 'placeholder-road' });
  }

  /* site pad (wall strip), roads incl. gate apron */
  MAT.pad = std({ color: 0xffffff, map: T.gravel, roughness: 1 });
  { const gb = new GB(); topFace(gb, B, -0.012, p => [p.x / 2, p.y / 2]); addMesh(gb.geom(), MAT.pad, { group: SG }); }
  MAT.road = std({ color: 0xffffff, map: T.concrete, roughness: .93 });
  {
    const gb = new GB(); topFace(gb, I, Y_ROAD, ruv);
    const hw = 7.4, P = [];
    for (const [s, k] of [[-1, -3.2], [1, -3.2], [1, 9], [-1, 9]]) P.push({ x: A.x + eDir.x * hw * s + nOut.x * k, y: A.y + eDir.y * hw * s + nOut.y * k });
    topFace(gb, P, Y_ROAD + 0.004, ruv);
    addMesh(gb.geom(), MAT.road, { group: SG, name: 'roads' });
  }

  /* block plinths (crushed stone) + kerbs */
  MAT.plinth = std({ color: 0xffffff, map: T.gravel, roughness: 1 });
  MAT.kerb = std({ color: 0xffffff, map: T.plaster, roughness: .85 });
  {
    const gp = new GB(), gk = new GB();
    for (const b of blocks) {
      topFace(gp, b, Y_PLINTH, p => [p.x / 2, p.y / 2]);
      const inr = inset(b, 0.2);
      for (let i = 0; i < b.length; i++) {
        const j = (i + 1) % b.length, a = b[i], c = b[j], ai = inr[i], ci = inr[j];
        gk.quad({ p: [a.x, Y_KERB, a.y], uv: [a.x / 2, a.y / 2] }, { p: [c.x, Y_KERB, c.y], uv: [c.x / 2, c.y / 2] }, { p: [ci.x, Y_KERB, ci.y], uv: [ci.x / 2, ci.y / 2] }, { p: [ai.x, Y_KERB, ai.y], uv: [ai.x / 2, ai.y / 2] }, UP);
      }
      sideFaces(gk, b, 0, Y_KERB, .5);
    }
    addMesh(gp.geom(), MAT.plinth, { group: SG, name: 'plinths' });
    OBJ.kerbs = addMesh(gk.geom(), MAT.kerb, { group: SG, cast: false, name: 'kerbs' });
  }

  /* road-facing block edges (for kerb AO, lights, trees, drains) */
  const roadEdges = [];
  for (const b of blocks) for (let i = 0; i < b.length; i++) {
    const a = b[i], c = b[(i + 1) % b.length], L = Math.hypot(c.x - a.x, c.y - a.y); if (L < 3) continue;
    const n = outwardN(b, i), m = { x: (a.x + c.x) / 2 + n.x * 2, y: (a.y + c.y) / 2 + n.y * 2 };
    if (inRoad(m)) roadEdges.push({ a, c, L, n, d: { x: (c.x - a.x) / L, y: (c.y - a.y) / L } });
  }
  SITE.roadEdges = roadEdges;

  buildPlots();
  buildWallAndArch();

  /* street lights: 30 m along kerbs, thinned so sides alternate */
  const lights = [];
  for (const e of roadEdges) for (let t = 6; t < e.L - 3; t += 30) {
    const p = { x: e.a.x + e.d.x * t + e.n.x * 0.6, y: e.a.y + e.d.y * t + e.n.y * 0.6 };
    if (Math.hypot(p.x - A.x, p.y - A.y) < 14) continue;
    if (lights.some(l => Math.hypot(l.x - p.x, l.y - p.y) < 21)) continue;
    lights.push({ ...p, n: e.n });
  }
  // the gate stretch of the avenue
  for (const s of [-1, 1]) { const t = 16; lights.push({ x: A.x + aW.x * t + perp.x * s * 4.0, y: A.y + aW.y * t + perp.y * s * 4.0, n: { x: -perp.x * s, y: -perp.y * s } }); }
  SITE.lights = lights;
  MAT.pole = std({ color: 0xffffff, roughness: .55, metalness: .3 });
  MAT.head = std({ color: 0xffffff, roughness: .5, emissive: 0x000000 });
  MAT.pool = new THREE.MeshBasicMaterial({ color: 0xffd9a0, alphaMap: T.radial, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  {
    const pole = new THREE.CylinderGeometry(0.06, 0.1, 7, 8).translate(0, 3.5, 0);
    const arm = new THREE.BoxGeometry(1.5, 0.07, 0.07).translate(0.72, 6.92, 0);
    const head = new THREE.BoxGeometry(0.62, 0.13, 0.26).translate(1.42, 6.84, 0);
    const pool = new THREE.CircleGeometry(6.5, 28).rotateX(-Math.PI / 2);
    const mp = new THREE.InstancedMesh(mergeGeometries([pole, arm]), MAT.pole, lights.length);
    const mh = new THREE.InstancedMesh(head, MAT.head, lights.length), mpool = new THREE.InstancedMesh(pool, MAT.pool, lights.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1);
    lights.forEach((l, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-l.n.y, l.n.x));
      m.compose(new THREE.Vector3(l.x, 0, l.y), q, s1); mp.setMatrixAt(i, m); mh.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(l.x + l.n.x * 2.6, 0.03, l.y + l.n.y * 2.6), q, s1); mpool.setMatrixAt(i, m);
    });
    mp.castShadow = true; mh.castShadow = true; mpool.visible = false;
    SG.add(mp, mh, mpool); OBJ.pools = mpool;
  }

  /* avenue + perimeter trees, 10 m */
  const trees = [];
  const nearLight = p => lights.some(l => Math.hypot(l.x - p.x, l.y - p.y) < 3.2);
  const avDist = p => Math.abs((p.x - A.x) * perp.x + (p.y - A.y) * perp.y);
  for (const e of roadEdges) {
    if (Math.abs(e.d.x * aW.x + e.d.y * aW.y) < .9) continue;
    const mid = { x: (e.a.x + e.c.x) / 2 + e.n.x * 4.5, y: (e.a.y + e.c.y) / 2 + e.n.y * 4.5 };
    if (avDist(mid) > 4) continue;
    for (let t = 4; t < e.L - 3; t += 10) { const p = { x: e.a.x + e.d.x * t + e.n.x * 1.25, y: e.a.y + e.d.y * t + e.n.y * 1.25 }; if (!nearLight(p)) trees.push(p); }
  }
  for (let t = 9; t < 26; t += 10) for (const s of [-1, 1]) { const p = { x: A.x + aW.x * t + perp.x * s * 3.6, y: A.y + aW.y * t + perp.y * s * 3.6 }; if (!nearLight(p)) trees.push(p); }
  for (let i = 0; i < B.length; i++) {
    const a = B[i], c = B[(i + 1) % B.length], L = Math.hypot(c.x - a.x, c.y - a.y), n = outwardN(B, i), d = { x: (c.x - a.x) / L, y: (c.y - a.y) / L };
    for (let t = 5; t < L - 4; t += 10) {
      const p = { x: a.x + d.x * t - n.x * 2.8, y: a.y + d.y * t - n.y * 2.8 };
      if (Math.hypot(p.x - A.x, p.y - A.y) < 14 || !inRoad(p) || clearance(p) < 2.4 || nearLight(p) || trees.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 6)) continue;
      trees.push(p);
    }
  }
  SITE.trees = trees;
  MAT.canopy = std({ color: 0xffffff, roughness: .92, flatShading: true });
  MAT.trunk = std({ color: 0xffffff, roughness: .9 });
  {
    const r = rng(5), trG = new THREE.CylinderGeometry(0.08, 0.13, 1, 6).translate(0, .5, 0);
    const canG = mergeGeometries([new THREE.IcosahedronGeometry(.86, 1).translate(0, -.08, 0), new THREE.IcosahedronGeometry(.6, 1).translate(.42, .3, .12), new THREE.IcosahedronGeometry(.55, 1).translate(-.36, .34, -.2), new THREE.IcosahedronGeometry(.5, 1).translate(.05, .62, .32)]);
    canG.computeVertexNormals();
    const mc = new THREE.InstancedMesh(canG, MAT.canopy, trees.length), mt = new THREE.InstancedMesh(trG, MAT.trunk, trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); OBJ.treeTone = [];
    trees.forEach((p, i) => {
      const h = 4.5 + r() * 1.5, trunkH = 1.7 + r() * .4, cr = 1.35 + r() * .45, ch = (h - trunkH) / 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      m.compose(new THREE.Vector3(p.x, trunkH + ch * .92, p.y), q, new THREE.Vector3(cr, ch, cr)); mc.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, 0, p.y), q, new THREE.Vector3(1, trunkH + .3, 1)); mt.setMatrixAt(i, m);
      OBJ.treeTone.push(r() * 3 | 0);
    });
    mc.castShadow = mt.castShadow = true; mc.receiveShadow = true;
    SG.add(mc, mt); OBJ.canopy = mc;
  }

  /* drain covers on road centrelines, 30 m */
  {
    const pts = [];
    for (const e of roadEdges) for (let t = 8; t < e.L - 4; t += 30) {
      const p = { x: e.a.x + e.d.x * t + e.n.x * ROAD_W / 2, y: e.a.y + e.d.y * t + e.n.y * ROAD_W / 2 };
      if (!inRoad(p) || clearance(p) < 3.9 || pts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 18)) continue; pts.push(p);
    }
    MAT.drain = std({ color: 0xffffff, roughness: .6, metalness: .35 });
    const g = new THREE.CylinderGeometry(0.3, 0.3, 0.02, 20), mi = new THREE.InstancedMesh(g, MAT.drain, pts.length), m = new THREE.Matrix4();
    pts.forEach((p, i) => { m.makeTranslation(p.x, 0.012, p.y); mi.setMatrixAt(i, m); }); mi.receiveShadow = true; SG.add(mi);
  }

  /* baked contact darkening: wall base, kerb base, under trees */
  MAT.contact = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: T.strip, transparent: true, opacity: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  {
    const gb = new GB(), strip = (a, c, n, w, y0) => {
      gb.quad({ p: [a.x, y0, a.y], uv: [0, 0] }, { p: [c.x, y0, c.y], uv: [0, 1] }, { p: [c.x + n.x * w, y0, c.y + n.y * w], uv: [1, 1] }, { p: [a.x + n.x * w, y0, a.y + n.y * w], uv: [1, 0] }, UP);
    };
    for (const e of roadEdges) strip(e.a, e.c, e.n, 0.75, 0.006);
    for (let i = 0; i < B.length; i++) {
      const a = B[i], c = B[(i + 1) % B.length], L = Math.hypot(c.x - a.x, c.y - a.y), n = outwardN(B, i), d = { x: (c.x - a.x) / L, y: (c.y - a.y) / L }, inw = { x: -n.x, y: -n.y };
      for (let t = 0; t < L; t += 3) {
        const t2 = Math.min(L, t + 3), p = { x: a.x + d.x * t + inw.x * .23, y: a.y + d.y * t + inw.y * .23 }, q = { x: a.x + d.x * t2 + inw.x * .23, y: a.y + d.y * t2 + inw.y * .23 };
        const mid = { x: (p.x + q.x) / 2 + inw.x * .8, y: (p.y + q.y) / 2 + inw.y * .8 };
        const y = blocks.some(b => inPoly(mid, b)) ? Y_KERB + .004 : 0.008;
        strip(p, q, inw, 1.5, y);
        const po = { x: a.x + d.x * t + n.x * 0.02, y: a.y + d.y * t + n.y * 0.02 }, qo = { x: a.x + d.x * t2 + n.x * 0.02, y: a.y + d.y * t2 + n.y * 0.02 };
        if (i !== ei || Math.abs(t - aT) > 9) strip(po, qo, n, 1.5, -0.01);
      }
    }
    addMesh(gb.geom(), MAT.contact, { group: SG, receive: false, name: 'contact' }).renderOrder = 2;
    MAT.blob = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: T.radial, transparent: true, opacity: .26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const bm = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), MAT.blob, trees.length), m = new THREE.Matrix4();
    trees.forEach((p, i) => { m.makeTranslation(p.x, 0.02, p.y); bm.setMatrixAt(i, m); }); bm.renderOrder = 2; SG.add(bm);
  }

  /* scale figures at the gate (faceless, 1.7 m) */
  {
    MAT.figure = std({ color: 0xffffff, roughness: .8 });
    const body = new THREE.CapsuleGeometry(0.2, 1.05, 3, 8).translate(0, 0.72, 0), head = new THREE.SphereGeometry(0.115, 10, 8).translate(0, 1.58, 0);
    const g = mergeGeometries([body.toNonIndexed(), head.toNonIndexed()]);
    const spots = [[22, -1.6], [22.7, -0.9], [30, 2.6]], mi = new THREE.InstancedMesh(g, MAT.figure, spots.length), m = new THREE.Matrix4();
    spots.forEach(([t, s], i) => { m.makeTranslation(A.x + aW.x * t + perp.x * s, 0, A.y + aW.y * t + perp.y * s); mi.setMatrixAt(i, m); });
    mi.castShadow = true; SG.add(mi);
  }
}

/* ================= plots, inlays, pegs, labels ================= */
function buildPlots() {
  const gb = new GB(['aPlot', 'aTop', 'aHatch', 'aLift']), edges = [];
  for (const p of plots) {
    const P = inset(p.poly, GAP); p.top = P; p.v0 = gb.count;
    const ex = { aPlot: p.i, aTop: 1 }, exB = { aPlot: p.i, aTop: 0 };
    topFace(gb, P, Y_PLOT, q => [q.x / 3, q.y / 3], ex);
    p.vTop = gb.count;
    sideFaces(gb, P, Y_PLINTH - .01, Y_PLOT, .33, ex, exB);
    p.v1 = gb.count;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; edges.push(a.x, Y_PLOT + .004, a.y, b.x, Y_PLOT + .004, b.y); }
    // label frame + peg position
    const R = { x: p.u.x, y: p.u.y };
    const I5 = inset(p.poly, 0.6); let minU = 0, maxU = 0, minR = 0, maxR = 0;
    for (const q of I5) { const dx = q.x - p.c.x, dy = q.y - p.c.y, r = dx * R.x + dy * R.y, u = -(dx * p.n.x + dy * p.n.y); minR = Math.min(minR, r); maxR = Math.max(maxR, r); minU = Math.min(minU, u); maxU = Math.max(maxU, u); }
    p.extAlong = 2 * Math.min(maxR, -minR); p.extDepth = 2 * Math.min(maxU, -minU);
    const ia = inset(p.poly, .95), fi = p.poly.indexOf(p.fa);
    p.peg = ia[fi] || { x: p.c.x, y: p.c.y };
  }
  const g = gb.geom(); OBJ.plotGeom = g;
  MAT.plot = std({ vertexColors: true, map: T.soil, roughness: .96 });
  MAT.plot.userData.u = { uHatch: { value: new THREE.Color() } };
  MAT.plot.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, MAT.plot.userData.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTop; attribute float aHatch; attribute float aLift; varying float vHatch; varying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += aLift * aTop; vHatch = aHatch;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHatch; varying float vHatch; varying vec3 vWP;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vHatch > 0.001) { float k = (vWP.x - vWP.z) / 1.2; float f = fract(k); float dd = min(f, 1.0 - f); float w = fwidth(k) * 1.2;
          float line = 1.0 - smoothstep(0.09, 0.09 + w, dd); diffuseColor.rgb = mix(diffuseColor.rgb, uHatch, line * vHatch * 0.85); }`);
  };
  OBJ.plots = addMesh(g, MAT.plot, { receive: true, name: 'plots' });
  // edges, fading with distance
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  MAT.edges = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { color: { value: new THREE.Color() }, opacity: { value: .2 }, fadeNear: { value: 70 }, fadeFar: { value: 820 } },
    vertexShader: 'varying float vD; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 color; uniform float opacity, fadeNear, fadeFar; varying float vD; void main(){ gl_FragColor = vec4(color, opacity * (1. - smoothstep(fadeNear, fadeFar, vD))); }',
  });
  OBJ.edges = new THREE.LineSegments(eg, MAT.edges); OBJ.edges.renderOrder = 3; scene.add(OBJ.edges);
  // status inlays, plates, glyphs, pegs, selection ribbon
  MAT.inlay = std({ vertexColors: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  MAT.plate = std({ vertexColors: true, map: T.plate, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  MAT.glyph = std({ vertexColors: true, map: ATLAS.tex, transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  OBJ.inlay = addMesh(new THREE.BufferGeometry(), MAT.inlay, { name: 'inlays' });
  OBJ.plates = addMesh(new THREE.BufferGeometry(), MAT.plate, { name: 'plates' });
  OBJ.glyphs = addMesh(new THREE.BufferGeometry(), MAT.glyph, { receive: false, name: 'numbers' }); OBJ.glyphs.renderOrder = 4;
  MAT.peg = std({ roughness: .5 });
  OBJ.pegs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 10).translate(0, 0.31, 0), MAT.peg, plots.length);
  OBJ.pegs.castShadow = true; scene.add(OBJ.pegs);
  MAT.ribbon = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  OBJ.ribbon = new THREE.Mesh(new THREE.BufferGeometry(), MAT.ribbon); OBJ.ribbon.visible = false; scene.add(OBJ.ribbon);
  // per-plot current/target colours
  for (const p of plots) { p.cWash = new THREE.Color(); p.cInk = new THREE.Color(); p.cText = new THREE.Color(); p.cGlb = new THREE.Color(); p.fill = 0; p.desat = 0; p.hatch = 0; }
  buildInlays(); buildLabels(true);
}

function buildInlays() {
  const gb = new GB();
  for (const p of plots) {
    const w = p.status === 'available' ? pal?.plot.inlay ?? .34 : p.status === 'hold' ? .13 : .16;
    const o = inset(p.poly, .34), n = inset(p.poly, .34 + w), y = Y_PLOT + .006 + p.lift; p.inl0 = gb.count;
    for (let i = 0; i < o.length; i++) {
      const j = (i + 1) % o.length;
      gb.quad({ p: [o[i].x, y, o[i].y] }, { p: [o[j].x, y, o[j].y] }, { p: [n[j].x, y, n[j].y] }, { p: [n[i].x, y, n[i].y] }, UP);
    }
    p.inl1 = gb.count;
  }
  OBJ.inlay.geometry.dispose(); OBJ.inlay.geometry = gb.geom();
  writeColors();
}

let labelSig = '';
function labelFrame(p, F2) {
  const cands = [{ x: -p.n.x, y: -p.n.y }, { x: p.n.x, y: p.n.y }, { x: p.u.x, y: p.u.y }, { x: -p.u.x, y: -p.u.y }];
  let bi = 0, bd = -2; cands.forEach((c, i) => { const d = c.x * F2.x + c.y * F2.y; if (d > bd + 1e-6) { bd = d; bi = i; } });
  return bi;
}
function viewUp2() {
  const f = new THREE.Vector3(), u = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  camera.getWorldDirection(f); let x = f.x + u.x, y = f.z + u.z; const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l };
}
function buildLabels(force) {
  const F2 = viewUp2(); const pick = plots.map(p => labelFrame(p, F2)); const sig = pick.join('') + '|' + plots.map(p => p.lift.toFixed(2)).join(',') + '|' + S.sel;
  const sel = S.sel ? byNo[S.sel] : null, adj = sel ? adjacent(sel) : null;
  if (!force && sig === labelSig) return; labelSig = sig;
  const gp = new GB(), gg = new GB();
  plots.forEach((p, k) => {
    const c = [{ x: -p.n.x, y: -p.n.y }, { x: p.n.x, y: p.n.y }, { x: p.u.x, y: p.u.y }, { x: -p.u.x, y: -p.u.y }][pick[k]];
    const U = c, R = { x: -U.y, y: U.x };
    const along = pick[k] < 2; const extR = along ? p.extAlong : p.extDepth, extU = along ? p.extDepth : p.extAlong;
    const chars = [...p.no]; const adv = chars.reduce((s, ch) => s + (ATLAS.adv[ch] || .6), 0);
    let q = Math.min(5.4, extU * .34 / .55, extR * .66 / adv); if (p === sel) q = Math.min(q * 1.3, extU * .46 / .55, extR * .86 / adv); p.labelQ = q;
    const W = q * adv, y0 = Y_PLOT + .01 + p.lift, ctr = p.c;
    const at = (lx, ly, y) => [ctr.x + R.x * lx + U.x * ly, y, ctr.y + R.y * lx + U.y * ly];
    const pw = W / 2 + q * .2, ph = q * .44; p.pl0 = gp.count; p.gl0 = p.gl1 = 0;
    if (adj && adj.has(p)) { p.pl1 = p.pl0; p.gl0 = p.gl1 = gg.count; return; }   // the selected plot's plate wins: neighbours' plates step aside
    gp.quad({ p: at(-pw, -ph, y0), uv: [0, 0] }, { p: at(pw, -ph, y0), uv: [1, 0] }, { p: at(pw, ph, y0), uv: [1, 1] }, { p: at(-pw, ph, y0), uv: [0, 1] }, UP);
    p.pl1 = gp.count; p.gl0 = gg.count;
    let pen = -W / 2;
    for (const ch of chars) {
      const gi = GLYPHS.indexOf(ch); if (gi < 0) continue; const u0 = gi * 128 / 2048, u1 = (gi + 1) * 128 / 2048, x0 = pen - q * 6 / 128;
      gg.quad({ p: at(x0, -q / 2, y0 + .006), uv: [u0, 0] }, { p: at(x0 + q, -q / 2, y0 + .006), uv: [u1, 0] }, { p: at(x0 + q, q / 2, y0 + .006), uv: [u1, 1] }, { p: at(x0, q / 2, y0 + .006), uv: [u0, 1] }, UP);
      pen += q * ATLAS.adv[ch];
    }
    p.gl1 = gg.count;
  });
  OBJ.plates.geometry.dispose(); OBJ.plates.geometry = gp.geom();
  OBJ.glyphs.geometry.dispose(); OBJ.glyphs.geometry = gg.geom();
  const m = new THREE.Matrix4();
  plots.forEach(p => { m.makeTranslation(p.peg.x, Y_PLOT + p.lift, p.peg.y); OBJ.pegs.setMatrixAt(p.i, m); }); OBJ.pegs.instanceMatrix.needsUpdate = true;
  writeColors();
}

/* colours: targets from status, filter and palette; 200 ms fade */
const tmpC = new THREE.Color(), tmpD = new THREE.Color();
const GLB_FILL = { available: ['#86B36A', .5], hold: ['#E2A93C', .52], sold: ['#D2483A', .55] };   // colour + mix over the baked soil
function targets(p) {
  const P = pal.plot, d = p.dim;
  const wash = new THREE.Color(P[p.status + 'Wash']).lerp(tmpC.set(P.dim), d * .75);
  const ink = new THREE.Color(P[p.status]); if (p.status === 'sold') ink.lerp(tmpD.set(P.soldWash), .22); ink.lerp(tmpC.set(P.dim), d * .8);
  const text = new THREE.Color(P.text).lerp(tmpC.set(P.dim), d * .55);
  if (p.status === 'sold') text.lerp(tmpC.set(P.soldWash), .25 + d * .2);
  // baked-model pads: white-base atlas, so the colour TINTS it. Subtle green / amber / muted grey (+ desaturate + hatch for sold)
  const glb = new THREE.Color(GLB_FILL[p.status][0]).lerp(tmpC.set('#B9B4AC'), d * .8);
  return { wash, ink, text, glb, fill: GLB_FILL[p.status][1] * (1 - d * .5), desat: d * .5, hatch: p.status === 'sold' ? .5 - d * .3 : 0 };
}
let fade = null;
function recolour(instant) {
  planPaint();
  const from = plots.map(p => ({ wash: p.cWash.clone(), ink: p.cInk.clone(), text: p.cText.clone(), glb: p.cGlb.clone(), fill: p.fill, desat: p.desat, hatch: p.hatch })), to = plots.map(targets);
  if (instant || reduced) { plots.forEach((p, i) => { p.cWash.copy(to[i].wash); p.cInk.copy(to[i].ink); p.cText.copy(to[i].text); p.cGlb.copy(to[i].glb); p.fill = to[i].fill; p.desat = to[i].desat; p.hatch = to[i].hatch; }); writeColors(); req(); return; }
  fade = { t0: performance.now(), from, to };
}
function stepFade(now) {
  const k = clamp((now - fade.t0) / 200, 0, 1), e = ease(k);
  plots.forEach((p, i) => { const a = fade.from[i], b = fade.to[i]; p.cWash.copy(a.wash).lerp(b.wash, e); p.cInk.copy(a.ink).lerp(b.ink, e); p.cText.copy(a.text).lerp(b.text, e); p.cGlb.copy(a.glb).lerp(b.glb, e); p.fill = a.fill + (b.fill - a.fill) * e; p.desat = a.desat + (b.desat - a.desat) * e; p.hatch = a.hatch + (b.hatch - a.hatch) * e; });
  writeColors(); if (k >= 1) fade = null;
}
function writeColors() {
  if (!pal || !OBJ.plotGeom) return;
  const g = OBJ.plotGeom, col = g.attributes.color.array, hat = g.attributes.aHatch.array, lif = g.attributes.aLift.array;
  for (const p of plots) {
    const w = p.cWash, side = tmpC.copy(w).multiplyScalar(.82);
    for (let v = p.v0; v < p.v1; v++) { const c = v < p.vTop ? w : side; col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; hat[v] = v < p.vTop ? p.hatch : 0; lif[v] = p.lift; }
  }
  g.attributes.color.needsUpdate = g.attributes.aHatch.needsUpdate = g.attributes.aLift.needsUpdate = true;
  const ig = OBJ.inlay.geometry; if (ig.attributes.color) { const a = ig.attributes.color.array; for (const p of plots) for (let v = p.inl0; v < p.inl1; v++) { a[v * 3] = p.cInk.r; a[v * 3 + 1] = p.cInk.g; a[v * 3 + 2] = p.cInk.b; } ig.attributes.color.needsUpdate = true; }
  const pg = OBJ.plates.geometry, gg = OBJ.glyphs.geometry;
  if (pg.attributes.color) {
    const a = pg.attributes.color.array, b = gg.attributes.color.array, plate = new THREE.Color(pal.plot.plate);
    for (const p of plots) {
      tmpD.copy(plate).lerp(S.glb ? p.cGlb : p.cWash, (S.glb ? .18 : .35) + p.dim * .4);
      for (let v = p.pl0; v < p.pl1; v++) { a[v * 3] = tmpD.r; a[v * 3 + 1] = tmpD.g; a[v * 3 + 2] = tmpD.b; }
      for (let v = p.gl0; v < p.gl1; v++) { b[v * 3] = p.cText.r; b[v * 3 + 1] = p.cText.g; b[v * 3 + 2] = p.cText.b; }
    }
    pg.attributes.color.needsUpdate = gg.attributes.color.needsUpdate = true;
  }
  for (const p of plots) if (p.glb) { p.glb.material.color.set(0xffffff); p.glb.material.userData.u.uFill.value.copy(p.cGlb); p.glb.material.userData.u.uFillAmt.value = p.fill; p.glb.material.userData.u.uDesat.value = p.desat; p.glb.material.userData.u.uHatchAmt.value = p.hatch; p.glb.position.y = p.glbY + p.lift; }
  for (const p of plots) OBJ.pegs.setColorAt(p.i, p.cInk); if (OBJ.pegs.instanceColor) OBJ.pegs.instanceColor.needsUpdate = true;
  req();
}
function onStatusChange() { buildInlays(); recolour(false); counts(); renderList(); if (S.sel) renderCard(); updateEnquire(); }

/* ================= wall, solar fence, arch ================= */
function buildWallAndArch() {
  const { B, A, nOut, eDir, ei, aT } = SITE, SG = OBJ.static;
  MAT.wall = std({ color: 0xffffff, map: T.plaster, roughness: .88 });
  MAT.coping = std({ color: 0xffffff, map: T.plaster, roughness: .7 });
  const wallG = [], copG = [], pillars = [], posts = [], wires = [];
  const s = Math.sign(area(B)) || 1;
  const seg = (p, q) => {
    const L = Math.hypot(q.x - p.x, q.y - p.y); if (L < .3) return; const d = { x: (q.x - p.x) / L, y: (q.y - p.y) / L }, inw = { x: -d.y * s, y: d.x * s };
    const c = { x: (p.x + q.x) / 2 + inw.x * .115, y: (p.y + q.y) / 2 + inw.y * .115 }, rot = -Math.atan2(d.y, d.x);
    wallG.push(new THREE.BoxGeometry(L + .23, 1.8, .23).rotateY(rot).translate(c.x, .9, c.y));
    copG.push(new THREE.BoxGeometry(L + .31, .08, .31).rotateY(rot).translate(c.x, 1.84, c.y));
    const n = Math.max(1, Math.round(L / 3));
    for (let k = 0; k <= n; k++) { const t = k / n * L; pillars.push({ x: p.x + d.x * t + inw.x * .115, y: p.y + d.y * t + inw.y * .115, rot }); }
    for (const h of [1.95, 2.1, 2.25, 2.4, 2.55]) wires.push(p.x + inw.x * .115, h, p.y + inw.y * .115, q.x + inw.x * .115, h, q.y + inw.y * .115);
  };
  for (let i = 0; i < B.length; i++) {
    const a = B[i], c = B[(i + 1) % B.length];
    if (i === ei) {
      const gap = 7.5; const p1 = { x: a.x + eDir.x * (aT - gap), y: a.y + eDir.y * (aT - gap) }, p2 = { x: a.x + eDir.x * (aT + gap), y: a.y + eDir.y * (aT + gap) };
      seg(a, p1); seg(p2, c);
    } else seg(a, c);
  }
  const wg = mergeGeometries(wallG), cg = mergeGeometries(copG);
  const wuv = g => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) * .5, p.getY(i) * .5); };
  wuv(wg); wuv(cg);
  addMesh(wg, MAT.wall, { group: SG, cast: true, name: 'wall' }); addMesh(cg, MAT.coping, { group: SG, cast: true, name: 'coping' });
  const pg = new THREE.BoxGeometry(.35, 1.96, .35).translate(0, .98, 0), pm = new THREE.InstancedMesh(pg, MAT.coping, pillars.length);
  MAT.post = std({ color: 0x4a4845, roughness: .5, metalness: .5 });
  const po = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .72, .035).translate(0, 2.3, 0), MAT.post, pillars.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  pillars.forEach((p, i) => { q.setFromAxisAngle(Y, p.rot); m.compose(new THREE.Vector3(p.x, 0, p.y), q, one); pm.setMatrixAt(i, m); po.setMatrixAt(i, m); });
  pm.castShadow = true; pm.receiveShadow = true; SG.add(pm, po);
  const wgeo = new THREE.BufferGeometry(); wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  MAT.wire = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { color: { value: new THREE.Color(0x3c3a38) }, opacity: { value: .55 }, fadeNear: { value: 25 }, fadeFar: { value: 230 } }, vertexShader: MAT.edges.vertexShader, fragmentShader: MAT.edges.fragmentShader });
  SG.add(new THREE.LineSegments(wgeo, MAT.wire));

  // Grand Entrance Arch (12 m clear span, 6 m clear height; size assumed, confirm from a photo)
  MAT.archStone = std({ color: 0xffffff, map: T.plaster, roughness: .8 });
  MAT.brass = std({ color: 0xffffff, roughness: .38, metalness: .85 });
  MAT.panel = std({ color: 0xffffff, roughness: .55, metalness: .1 });
  const rot = -Math.atan2(eDir.y, eDir.x);
  const place = (g, along, y, out = 0) => g.rotateY(rot).translate(A.x + eDir.x * along + nOut.x * out, y, A.y + eDir.y * along + nOut.y * out);
  const stone = [], brass = [];
  for (const sd of [-1, 1]) {
    const al = sd * 6.75;
    stone.push(place(new THREE.BoxGeometry(1.5, 8, 1.5), al, 4));
    stone.push(place(new THREE.BoxGeometry(2.0, .45, 2.0), al, .225));
    brass.push(place(new THREE.BoxGeometry(1.56, .16, 1.56), al, .9));
    brass.push(place(new THREE.BoxGeometry(1.56, .16, 1.56), al, 5.6));
    stone.push(place(new THREE.BoxGeometry(1.85, .28, 1.85), al, 8.14));
    // low flank walls stepping down to the compound wall
    stone.push(place(new THREE.BoxGeometry(1.6, 2.6, .5), sd * 8.3, 1.3));
  }
  brass.push(place(new THREE.BoxGeometry(15, 1.8, 1.0), 0, 6.9));
  brass.push(place(new THREE.BoxGeometry(15.4, .12, 1.2), 0, 7.86));
  addMesh(mergeGeometries(stone), MAT.archStone, { group: SG, cast: true, name: 'arch-stone' });
  addMesh(mergeGeometries(brass), MAT.brass, { group: SG, cast: true, name: 'arch-brass' });
  const panG = mergeGeometries([0, 1].map(k => { const g = new THREE.PlaneGeometry(13.2, 1.22); if (k) g.rotateY(Math.PI); g.translate(0, 0, k ? -.505 : .505); return place(g, 0, 6.9); }));
  // plane +Z face points along local z; local z after rotateY(rot) = edge normal direction (either side covered)
  OBJ.archPanel = addMesh(panG, MAT.panel, { group: SG, name: 'arch-panel' });
}
function archLettering() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 190; const g = c.getContext('2d');
  g.fillStyle = pal.archAccent; g.fillRect(0, 0, 2048, 190);
  g.strokeStyle = pal.metal; g.lineWidth = 3; g.strokeRect(10, 10, 2028, 170);
  g.fillStyle = pal.id === 'royal' ? '#E2C27A' : '#D8B66C'; g.font = '600 96px "Anek Latin", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '22px';
  g.fillText('MYTHRI ENCLAVE', 1024, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  if (MAT.panel.map) MAT.panel.map.dispose(); MAT.panel.map = t; MAT.panel.needsUpdate = true;
}

/* ================= palette ================= */
let pmrem, envRT;
function applyPalette(first) {
  const P = pal, root = document.documentElement.style, body = document.body;
  body.dataset.palette = P.id;
  void root; // UI colours are fixed by style.css (one showcase look); palettes only drive the 3D scene.
  // sky, fog, background
  MAT.sky.uniforms.top.value.set(P.sky.top); MAT.sky.uniforms.horizon.value.set(P.sky.horizon); MAT.sky.uniforms.bottom.value.set(P.fog.color);
  scene.fog.color.set(P.fog.color); scene.fog.near = P.fog.near; scene.fog.far = P.fog.far;
  renderer.setClearColor(P.fog.color); renderer.toneMappingExposure = P.light.exposure;
  // lights: true Proddatur sun for this morning / this evening
  const s = suns[P.mode === 'evening' ? 'evening' : 'day'], r = Math.PI / 180;
  const dir = new THREE.Vector3(Math.sin(s.az * r) * Math.cos(s.el * r), Math.sin(s.el * r), -Math.cos(s.az * r) * Math.cos(s.el * r));
  OBJ.sun.position.copy(dir).multiplyScalar(700); OBJ.sun.target.position.set(0, 0, 0); OBJ.sun.target.updateMatrixWorld();
  OBJ.sun.color.set(P.light.sunColor); OBJ.sun.intensity = P.light.sunIntensity;
  OBJ.hemi.color.set(P.light.hemiSky); OBJ.hemi.groundColor.set(P.light.hemiGround); OBJ.hemi.intensity = P.light.hemiIntensity;
  // materials
  MAT.ground.color.set(P.ground); MAT.pdtr.color.set(P.env.majorRoad).multiplyScalar(P.id === 'gallery' ? .9 : 1); MAT.pad.color.set(P.plot.groove);
  MAT.road.color.set(P.road); MAT.plinth.color.set(P.plot.groove); MAT.kerb.color.set(P.kerb);
  MAT.wall.color.set(P.wall); MAT.coping.color.set(P.coping); MAT.archStone.color.set(P.arch); MAT.brass.color.set(P.metal);
  MAT.pole.color.set(P.id === 'daylight' ? '#6E6B66' : P.lamp.head); MAT.head.color.set(P.lamp.head);
  MAT.head.emissive.set(P.mode === 'evening' ? P.lamp.pool : '#000000'); MAT.head.emissiveIntensity = P.mode === 'evening' ? 1.6 : 0;
  MAT.pool.color.set(P.lamp.pool); MAT.pool.opacity = P.lamp.poolOpacity; OBJ.pools.visible = P.lamp.poolOpacity > 0;
  MAT.trunk.color.set(P.trunk); MAT.drain.color.set(P.roadJoint); MAT.figure.color.set(P.id === 'royal' ? '#E8DCC3' : P.id === 'daylight' ? '#6A625A' : '#D9D4CB');
  MAT.edges.uniforms.color.value.set(P.edges.color); MAT.edges.uniforms.opacity.value = Math.min(.35, P.edges.opacity);
  MAT.ribbon.color.set(P.plot.selected); MAT.plot.userData.u.uHatch.value.set(P.plot.soldHatch);
  MAT.contact.opacity = P.id === 'royal' ? .16 : .2;
  const fol = P.foliage.map(c => new THREE.Color(c)); OBJ.treeTone.forEach((k, i) => OBJ.canopy.setColorAt(i, fol[k])); OBJ.canopy.instanceColor.needsUpdate = true;
  archLettering();
  // sky environment for reflections (brass, plots)
  if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), MAT.sky));
  const g = new THREE.Mesh(new THREE.CircleGeometry(49, 24).rotateX(-Math.PI / 2).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: P.ground })); es.add(g);
  if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, 0.04); scene.environment = envRT.texture;
  scene.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m && m.isMeshStandardMaterial) m.envMapIntensity = P.light.env * (m === MAT.brass || /brass|bronze/.test(m.name) ? 2.2 : 1); });
  if (env && env.update) { try { const t0 = performance.now(); env.update(P); if (performance.now() - t0 > 20) console.warn('env.update slow'); } catch (e) { console.warn('env.update failed', e); } }
  GLBU.uHatch.value.set(P.plot.soldHatch); applySiteMode();
  buildInlays(); recolour(true);
  renderer.shadowMap.needsUpdate = true;
  caption(); sunNote();
  $$('#pals button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === P.id)));
  $$('.modes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === P.mode)));
  if (!first) setParam('palette', P.id === 'daylight' ? null : P.id);
  req();
}
function caption() {
  const s = suns[pal.mode === 'evening' ? 'evening' : 'day'];
  $('#caption').textContent = tl(pal.mode === 'evening' ? 'cap.eve' : 'cap.day', { t: s.label });
}
function sunNote() {
  const s = suns[pal.mode === 'evening' ? 'evening' : 'day'];
  $('#sunNote').textContent = `Sun for Proddatur at ${s.label} today: from the ${compassWord(s.az)}, ${Math.round(s.el)}° above the horizon.`;
}

/* ================= environment (workstream B) ================= */
async function loadEnvironment() {
  let mod;
  try { mod = await import('./env.js'); } catch (e) { return; }  // env.js not delivered yet: placeholder ground stays
  try {
    let sur = null;
    const url = mod.SURROUNDINGS_URL || '../data/surroundings.json';
    if (url) { try { sur = await (await fetch(url)).json(); } catch (e) { sur = null; } }
    const { B, A } = SITE;
    env = mod.buildEnvironment(scene, THREE, sur, { toWorld: F.toWorld, boundary: B.map(p => ({ x: p.x, z: p.y })), gate: { x: A.x, z: A.y }, tier, radius: 2000 });
    if (!env) return;
    if (env.group && !env.group.parent) scene.add(env.group);
    if (env.update) env.update(pal);
    landmarks = env.landmarks || [];
    const has = env.group && env.group.children.length > 0;
    if (has) { OBJ.pdtr.visible = false; $('#osm').textContent = '© OpenStreetMap contributors'; addEnvViews(); }
    scene.traverse(o => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m && m.isMeshStandardMaterial && m.envMapIntensity === 1) m.envMapIntensity = pal.light.env; });
    renderer.shadowMap.needsUpdate = true; req();
  } catch (e) { console.warn('Environment skipped:', e); }
}
function addEnvViews() {
  const rail = $('.rail');
  if (!rail.querySelector('[data-view=area]')) rail.querySelector('[data-view=tour]').insertAdjacentHTML('beforebegin', `<button type="button" data-view="area" data-i18n="tab.near">${tl('tab.near')}</button>`);
  railCue();
}
/* ================= baked site model (GLB) =================
   Loaded by path (window.MYTHRI_SITE_GLB); shown in the Realistic Daylight scene only.
   Plot nodes plots/plot_<no> (extras {no, cents}) get their own material clone so status can drive them. */
const GLB_URL = window.MYTHRI_SITE_GLB || null;
let SITEGLB = null;
const GLBU = { uHatch: { value: new THREE.Color() } };
async function fetchGLB(url) {
  try { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); return await new GLTFLoader().loadAsync(url); }
  catch (e) { console.warn('Site GLB not loaded, keeping the procedural site', e); return null; }
}
function glbPlotMat(src) {
  const m = src.clone(); m.userData.u = { uHatchAmt: { value: 0 }, uDesat: { value: 0 }, uFill: { value: new THREE.Color() }, uFillAmt: { value: 0 } };
  m.onBeforeCompile = sh => {
    sh.uniforms.uHatch = GLBU.uHatch; sh.uniforms.uHatchAmt = m.userData.u.uHatchAmt; sh.uniforms.uDesat = m.userData.u.uDesat; sh.uniforms.uFill = m.userData.u.uFill; sh.uniforms.uFillAmt = m.userData.u.uFillAmt;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying float vLY;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vLY = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHatch; uniform float uHatchAmt; uniform float uDesat; uniform vec3 uFill; uniform float uFillAmt; varying vec3 vWP; varying float vLY;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uDesat > 0.001) { float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum), uDesat); }
        if (vLY > -0.01) diffuseColor.rgb = mix(diffuseColor.rgb, uFill, uFillAmt);
        if (uHatchAmt > 0.001 && vLY > -0.01) { float k = (vWP.x - vWP.z) / 1.2; float f = fract(k); float dd = min(f, 1.0 - f); float w = fwidth(k) * 1.2;
          float line = 1.0 - smoothstep(0.09, 0.09 + w, dd); diffuseColor.rgb = mix(diffuseColor.rgb, uHatch, line * uHatchAmt * 0.85); }`);
  };
  m.customProgramCacheKey = () => 'mythri-glb-plot';
  return m;
}
function mountGLB(gltf) {
  const root = gltf.scene; root.name = 'site-glb';
  const mats = {}; let matched = 0;
  root.traverse(o => {
    if (o.isMesh) {
      let chain = '', q = o; while (q && q !== root) { chain += ' ' + q.name; q = q.parent; }
      o.receiveShadow = true; o.castShadow = !/site_floor|drain/.test(chain);
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => {
        if (!m) return; if (m.name) mats[m.name] = m;
        if (o.geometry?.attributes?.color) m.vertexColors = true;                         // COLOR_0 shading on foliage
        if (m.alphaTest > 0 || /leaf|grass|shrub/.test(m.name)) { m.alphaTest = m.alphaTest || .5; m.transparent = false; m.depthWrite = true; m.side = THREE.DoubleSide; m.needsUpdate = true; }
      });
    }
    const mm = /^plot_(.+)$/.exec(o.name || '');
    if (mm && o.isMesh && (o.userData?.no != null || byNo[mm[1]])) {
      const raw = String(o.userData?.no ?? mm[1]), p = byNo[raw] || byNo[raw.toUpperCase()];
      if (!p) return;
      o.material = glbPlotMat(o.material); o.userData.plot = p.no; p.glb = o; p.glbY = o.position.y; matched++;
    }
  });
  if (!matched) console.warn('Site GLB has no plot_<no> nodes that match the plan');
  root.traverse(o => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m && m.isMeshStandardMaterial) m.envMapIntensity = pal.light.env * (/brass|bronze/.test(m.name) ? 2.2 : 1); }); } });
  scene.add(root); SITEGLB = { root, mats, matched };
  applySiteMode(); writeColors();
}
function applySiteMode() {
  const g = !!SITEGLB && pal.id === 'daylight';
  if (SITEGLB) {
    SITEGLB.root.visible = g;
    const fl = SITEGLB.mats.site_floor; if (fl) fl.color.setRGB(.74, .72, .68);   // warm the concrete a touch under the blue sky light
    for (const lens of [SITEGLB.mats.lamp_lens, SITEGLB.mats.uplight_lens]) if (lens && lens.emissive) { lens.emissive.set(pal.mode === 'evening' ? pal.lamp.pool : '#000000'); lens.emissiveIntensity = pal.mode === 'evening' ? 1.6 : 0; }
  }
  S.glb = g; OBJ.static.visible = !g; OBJ.plots.visible = !g; OBJ.edges.visible = !g;
  if (typeof treeKey !== 'undefined' && controls) { treeKey = ''; treesFor(tour ? 'tour' : currentView); }
  renderer.shadowMap.needsUpdate = true; req();
}

/* ================= hero stills (Blender renders) ================= */
let HERO = null;
function heroPose(k) {
  const c = HERO && HERO[k]; if (!c || !c.position || !c.target || !c.file) return null;
  const V3 = a => new THREE.Vector3(+a[0], +a[1], +a[2]);
  return { pos: V3(c.position), tgt: V3(c.target), fov: +c.fov || 40, file: './assets/' + c.file, polar: 89, key: k };
}
function placeCamera(h) {
  controls.maxPolarAngle = 89 * Math.PI / 180;
  camera.position.copy(h.pos); controls.target.copy(h.tgt); camera.lookAt(h.tgt); setFov(h.fov); req();
}
function setFov(f) { if (Math.abs(camera.fov - f) > 1e-3) { camera.fov = f; camera.updateProjectionMatrix(); } }
function baseFov() { const st = $('#stage'); return st && st.clientWidth / Math.max(1, st.clientHeight) < 0.9 ? 36 : 30; }
function still(k, on, dur = 1100) {
  const el = $('#still'); el.style.transitionDuration = dur + 'ms';
  if (on) { const h = heroPose(k); if (!h) return; if (el.dataset.k !== k) { el.src = h.file; el.dataset.k = k; } el.hidden = false; void el.offsetWidth; el.style.opacity = 1; }
  else el.style.opacity = 0;
}

/* ================= camera views ================= */
const tmpV = new THREE.Vector3();
let tween = null, tour = null;
function fitDist(dir, target, pts, margin) {
  const cam = camera.clone(); cam.fov = baseFov(); let lo = 20, hi = 5000;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2; cam.position.copy(target).addScaledVector(dir, mid); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let ok = true; for (const p of pts) { tmpV.copy(p).project(cam); if (Math.abs(tmpV.x) > margin || Math.abs(tmpV.y) > margin || tmpV.z > 1) { ok = false; break; } }
    if (ok) hi = mid; else lo = mid;
  }
  return hi;
}
function sitePts() { const { B, A } = SITE; return [...B.map(p => new THREE.Vector3(p.x, 0, p.y)), ...B.map(p => new THREE.Vector3(p.x, 2, p.y)), new THREE.Vector3(A.x, 8, A.y)]; }
let northUp = false;
function viewPose(name) {
  const { aW, perp, A, nOut, C } = SITE, r = Math.PI / 180;
  const portrait = camera.aspect < 1;
  const rotv = (v, deg) => { const a = deg * r; return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }; };
  const toS = perp.y > 0 ? perp : { x: -perp.x, y: -perp.y };             // perpendicular pointing south
  if (name === 'overview') {
    let h, el;
    if (portrait) { h = rotv({ x: -aW.x, y: -aW.y }, 7); el = 36; }
    else { const d = { x: toS.x * .6 - aW.x * .8, y: toS.y * .6 - aW.y * .8 }, l = Math.hypot(d.x, d.y); h = { x: d.x / l, y: d.y / l }; el = 33; }
    const dir = new THREE.Vector3(h.x * Math.cos(el * r), Math.sin(el * r), h.y * Math.cos(el * r));
    const sh = portrait ? 30 : 34, tgt = new THREE.Vector3(C.x + h.x * sh, 0, C.y + h.y * sh);
    const d = fitDist(dir, tgt, sitePts(), portrait ? 1.0 : 1.08);
    return { pos: tgt.clone().addScaledVector(dir, d), tgt, polar: 78 };
  }
  if (name === 'plan') {
    const up = northUp ? { x: 0, y: -1 } : portrait ? aW : { x: -toS.x, y: -toS.y };
    const tgt = new THREE.Vector3(C.x, 0, C.y), dir = new THREE.Vector3(-up.x * .004, 1, -up.y * .004).normalize();
    const d = fitDist(dir, tgt, sitePts(), .92);
    return { pos: tgt.clone().addScaledVector(dir, d), tgt, polar: 78 };
  }
  if (name === 'arch') {
    const off = rotv(nOut, -14);
    return { pos: new THREE.Vector3(A.x + off.x * 35, 6, A.y + off.y * 35), tgt: new THREE.Vector3(A.x - nOut.x * 4, 5.2, A.y - nOut.y * 4), polar: 89 };
  }
  if (name === 'avenue') {
    return { pos: new THREE.Vector3(A.x + aW.x * 20 + perp.x * 1.2, 5, A.y + aW.y * 20 + perp.y * 1.2), tgt: new THREE.Vector3(A.x + aW.x * 140, 2.2, A.y + aW.y * 140), polar: 89 };
  }
  if (name === 'area') {
    const tgt = new THREE.Vector3(C.x, 0, C.y), h = new THREE.Vector3(-aW.x * .45 + toS.x * .5, 0, -aW.y * .45 + toS.y * .5).normalize(), el = 54 * Math.PI / 180;
    const dir = new THREE.Vector3(h.x * Math.cos(el), Math.sin(el), h.z * Math.cos(el));
    return { pos: tgt.clone().addScaledVector(dir, camera.aspect < 1 ? 1050 : 820), tgt, polar: 78 };   // independent of any selected plot
  }
  if (name === 'plot') return plotPose(byNo[S.sel]);
}
function plotPose(p) {
  const n = p.n, tgt = new THREE.Vector3(p.c.x, 0, p.c.y);
  const ph = !isDesk(), shift = ph && S.sel ? 12 : 0, out = ph ? 54 : 56, up = ph ? 84 : 86;   // ~57 deg pitch: the plate reads, trees don't hide it
  const pos = new THREE.Vector3(p.c.x + n.x * out, up, p.c.y + n.y * out);
  tgt.x += n.x * shift; tgt.z += n.y * shift; pos.x += n.x * shift; pos.z += n.y * shift;
  return { pos, tgt, polar: 78 };
}
function flyTo(pose, dur = 850, done) {
  if (!pose) return;
  if (pose.polar) controls.maxPolarAngle = Math.max(controls.maxPolarAngle, pose.polar * Math.PI / 180);
  if (reduced || dur === 0) { setFov(pose.fov || baseFov()); camera.position.copy(pose.pos); controls.target.copy(pose.tgt); camera.lookAt(pose.tgt); controls.update(); finishPolar(pose); done && done(); req(); return; }
  tween = { t0: performance.now(), dur, p0: camera.position.clone(), t0v: controls.target.clone(), p1: pose.pos, t1: pose.tgt, f0: camera.fov, f1: pose.fov || baseFov(), pose, done };
  controls.enabled = false;
}
function finishPolar(pose) { controls.maxPolarAngle = (pose.polar || 78) * Math.PI / 180; }
function stepTween(now) {
  const k = clamp((now - tween.t0) / tween.dur, 0, 1), e = ease(k);
  camera.position.lerpVectors(tween.p0, tween.p1, e);
  // lift the path a little on long moves so it reads as a crane move, not a zoom
  const span = tween.p0.distanceTo(tween.p1); camera.position.y += Math.sin(Math.PI * e) * Math.min(40, span * .08);
  controls.target.lerpVectors(tween.t0v, tween.t1, e); camera.lookAt(controls.target); setFov(tween.f0 + (tween.f1 - tween.f0) * e);
  if (k >= 1) { const t = tween; tween = null; controls.enabled = true; controls.update(); finishPolar(t.pose); t.done && t.done(); }
}
let currentView = 'overview';
function setView(name, instant) {
  if (name === 'tour') { startTour(); return; }
  if (name === 'plot' && !S.sel) { toast(tl('choose')); setTab('plots', { open: false }); openSheet(true); setTimeout(() => $('#q').focus(), 300); return; }
  endTour(); currentView = name;
  $$('.rail button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
  $('#northUp').hidden = name !== 'plan';
  const pn = $('#panel'); if (!isDesk() && name === 'area') { pn.classList.add('peek'); openSheet(false); pn.classList.remove('has-card'); $('#card').hidden = true; } else if (pn.classList.contains('peek')) { pn.classList.remove('peek'); renderCard(); }
  treesFor(name);
  flyTo(viewPose(name), instant ? 0 : 900);
}

/* ================= neighbours + tree modes ================= */
const adjCache = new Map();
function adjacent(p) {
  if (adjCache.has(p)) return adjCache.get(p);
  const out = new Set();
  for (const q of plots) { if (q === p || Math.hypot(q.c.x - p.c.x, q.c.y - p.c.y) > 60) continue; if (q.poly.some(a => p.poly.some(b => Math.hypot(a.x - b.x, a.y - b.y) < 1.5))) out.add(q); }
  adjCache.set(p, out); return out;
}
// overview / plan / neighbourhood: trees drop to 45% so fills and numbers read; arch, avenue, plot, tour: full trees.
// trees within 8 m of the selected plot step out of the way.
let treeScale = 1, treeAnim = null, treeKey = '';
function treeMeshes() {
  const L = [];
  if (S.glb && SITEGLB) SITEGLB.root.traverse(o => { if (o.isInstancedMesh && /trees_/.test(o.name + ' ' + (o.parent?.name || ''))) L.push(o); });
  else if (OBJ.canopy) OBJ.canopy.parent.children.forEach(o => { if (o.isInstancedMesh && (o === OBJ.canopy || o.material === MAT.trunk)) L.push(o); });
  return L;
}
function treesFor(view) {
  const small = view == null ? treeScale < 1 : ['overview', 'plan', 'area'].includes(view);
  const to = small ? .45 : 1; const key = to + '|' + S.sel + '|' + S.glb;
  if (key === treeKey && !treeAnim) return; treeKey = key;
  if (reduced) { treeScale = to; applyTrees(); return; }
  treeAnim = { t0: performance.now(), from: treeScale, to };
}
function stepTrees(now) {
  const k = clamp((now - treeAnim.t0) / 600, 0, 1); treeScale = treeAnim.from + (treeAnim.to - treeAnim.from) * ease(k); applyTrees(k < 1);
  if (k >= 1) treeAnim = null;
}
const tM = new THREE.Matrix4(), tS = new THREE.Matrix4();
function applyTrees(moving) {
  const sel = S.sel ? byNo[S.sel] : null;
  for (const im of treeMeshes()) {
    if (!im.userData.m0) im.userData.m0 = im.instanceMatrix.array.slice();
    const m0 = im.userData.m0, arr = im.instanceMatrix.array;
    for (let i = 0; i < im.count; i++) {
      tM.fromArray(m0, i * 16);
      const x = m0[i * 16 + 12], z = m0[i * 16 + 14], wp = new THREE.Vector3(x, 0, z).applyMatrix4(im.matrixWorld);
      let s = treeScale;
      if (sel) { const pt = { x: wp.x, y: wp.z }; let d = inPoly(pt, sel.poly) ? 0 : Infinity; if (d) for (let j = 0; j < sel.poly.length; j++) d = Math.min(d, segDist(pt, sel.poly[j], sel.poly[(j + 1) % sel.poly.length])); if (d < 8) s = 0; }
      if (im.material === MAT.trunk || /trunk/.test(im.name)) { /* trunks scale with their canopy */ }
      // scale about the tree's base: canopy instances in the procedural set sit above the base, so scale about y = 0
      tS.makeScale(s, s, s); const y = tM.elements[13]; tM.elements[13] = 0; tM.premultiply(tS); tM.elements[13] = y * s; tM.elements[12] = x; tM.elements[14] = z;
      tM.toArray(arr, i * 16);
    }
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && (im.boundingSphere = null);
  }
  if (!moving) renderer.shadowMap.needsUpdate = true;
  req();
}

/* ================= arrival tour =================
   Daylight + baked model: establishing still -> live flight to the arch -> avenue still -> live flight to the plot.
   Stills dissolve in and out at the exact camera they were rendered from, so the cut reads as one shot.
   Other scenes: one continuous flight. Captions are facts only; nothing in 3D points at the flyover. */
function startTour() {
  const { A, nOut, aW } = SITE;
  let p = S.sel ? byNo[S.sel] : null;
  if (!p) { const av = plots.filter(q => q.status === 'available'); p = av.sort((a, b) => Math.abs((a.c.x - A.x) * SITE.perp.x + (a.c.y - A.y) * SITE.perp.y) - Math.abs((b.c.x - A.x) * SITE.perp.x + (b.c.y - A.y) * SITE.perp.y))[0] || plots[0]; }
  const end = plotPose(p);
  if (reduced) { select(p.no, { fly: true }); return; }
  endTour(); if (tween) { tween = null; }
  const V = (x, y, z) => new THREE.Vector3(x, y, z), C = pts => new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5);
  const capPlot = [tl('tour.yours'), `${tl('plot', { no: p.no })} · ${cnt(p.cents)}`], capBuilt = [tl('tour.built'), tl('tour.builtSub')];
  const est = heroPose('establishing'), ave = heroPose('avenue'), segs = [];
  if (S.glb && est && ave) {
    segs.push({ hold: est, dur: 3600, still: 'establishing', jumpAt: 650, cap: [tl('tour.arrival'), tl('tour.where')] });
    const dA = Math.max(8, (ave.pos.x - A.x) * -aW.x + (ave.pos.z - A.y) * -aW.y), ax = ave.pos.x + aW.x * dA - A.x, az = ave.pos.z + aW.y * dA - A.y;  // avenue camera: distance back from the arch + side offset
    const back = d => V(A.x + ax - aW.x * d, 0, A.y + az - aW.y * d);
    const q1 = back(dA + 34), q2 = back(dA + 12); q1.y = 15; q2.y = 5;
    segs.push({ curve: C([est.pos, q1, q2, ave.pos]), dur: 7500, from: est, to: ave, caps: [[.3, tl('tour.ent'), tl('tour.arch')]] });
    segs.push({ hold: ave, dur: 3400, still: 'avenue', cap: [tl('tour.inside'), tl('tour.roads')] });
    segs.push({ curve: C([ave.pos, V(A.x + aW.x * 60, 6, A.y + aW.y * 60), V(A.x + aW.x * 105, 9, A.y + aW.y * 105), end.pos]), dur: 9000, from: ave, to: end, caps: [[.12, ...capBuilt], [.8, ...capPlot]] });
  } else {
    const pts = [];
    if (env && env.approach && env.approach.length > 1) env.approach.forEach(q => pts.push(V(q.x, Math.max(q.y, 4), q.z)));
    else pts.push(V(A.x + nOut.x * 1200, 150, A.y + nOut.y * 1200), V(A.x + nOut.x * 420, 40, A.y + nOut.y * 420));
    pts.push(V(A.x + nOut.x * 70, 9, A.y + nOut.y * 70), V(A.x + nOut.x * 12, 5, A.y + nOut.y * 12), V(A.x - aW.x * -10, 5.5, A.y - aW.y * -10),
      V(A.x + aW.x * 60, 6, A.y + aW.y * 60), V(A.x + aW.x * 105, 9, A.y + aW.y * 105), end.pos.clone());
    const n = pts.length - 1, uFromEnd = m => (n - m) / n;
    segs.push({ curve: C(pts), dur: 22000, from: null, to: end, caps: [[0, tl('tour.arrival'), tl('tour.where')], [uFromEnd(5), tl('tour.ent'), tl('tour.arch')],
      [uFromEnd(3) - .01, tl('tour.inside'), tl('tour.roads')], [uFromEnd(2), ...capBuilt], [uFromEnd(.6), ...capPlot]] });
  }
  tour = { segs, p, end, t0: performance.now(), si: -1, cap: '', f0: camera.fov };
  controls.enabled = false; controls.maxPolarAngle = 89 * Math.PI / 180; treesFor('tour');
  $$('.rail button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === 'tour')));
}
function tourCap(key, c) {
  if (tour.cap === key) return; tour.cap = key; const el = $('#tourcap');
  if (c) { el.innerHTML = `<small>${c[0]}</small>${c[1]}`; el.style.opacity = 1; }
}
function stepTour(now) {
  let t = now - tour.t0, i = 0;
  while (i < tour.segs.length && t > tour.segs[i].dur) { t -= tour.segs[i].dur; i++; }
  if (i >= tour.segs.length) { const p = tour.p; endTour(); setFov(baseFov()); select(p.no, { fly: false }); finishPolar({ polar: 78 }); return; }
  const s = tour.segs[i];
  if (i !== tour.si) { tour.si = i; s.out = false; s.f0 = camera.fov; if (s.still) still(s.still, true, 800); if (s.cap) tourCap(i + ':h', s.cap); }
  if (s.hold) {
    if (t >= (s.jumpAt || 0)) placeCamera(s.hold);
    if (s.still && !s.out && t > s.dur - 1150) { s.out = true; still(s.still, false, 1100); }
    return;
  }
  const k = clamp(t / s.dur, 0, 1), u = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  const pos = s.curve.getPoint(u), ahead = s.curve.getPoint(Math.min(1, u + .09));
  const look = ahead.clone(); look.y = Math.max(1.6, look.y - 1.2);
  if (u > .97) look.copy(ahead);
  if (s.from) look.lerp(s.from.tgt, ease(1 - clamp(u / .3, 0, 1)));
  look.lerp(s.to.tgt, ease(clamp((u - .75) / .25, 0, 1)));
  camera.position.copy(pos); controls.target.copy(look); camera.lookAt(look);
  setFov(s.f0 + ((s.to.fov || baseFov()) - s.f0) * ease(k));
  let ci = -1; s.caps.forEach((c, j) => { if (u >= c[0]) ci = j; });
  if (ci >= 0) tourCap(i + ':' + ci, [s.caps[ci][1], s.caps[ci][2]]);
}
function endTour() {
  if (!tour) return; tour = null; controls.enabled = true; controls.update(); $('#tourcap').style.opacity = 0; still(null, false, 500);
  $$('.rail button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === currentView)));
}

/* ================= controls & picking ================= */
function initControls() {
  controls = new OrbitControls(camera, $('#c'));
  controls.enableDamping = true; controls.dampingFactor = .085; controls.rotateSpeed = .55; controls.zoomSpeed = .9; controls.panSpeed = .8;
  controls.screenSpacePanning = false; controls.minDistance = 12; controls.maxDistance = 2500; controls.maxPolarAngle = 78 * Math.PI / 180;
  if ('zoomToCursor' in controls) controls.zoomToCursor = true;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
  controls.addEventListener('change', () => { const t = controls.target; if (t.length() > 1500) t.setLength(1500); t.y = clamp(t.y, 0, 30); req(); });
  controls.addEventListener('start', () => { endTour(); if (tween) { tween = null; controls.enabled = true; } });
  const cv = $('#c'); let down = null, lastTap = null;
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (tour) endTour(); });
  cv.addEventListener('pointerup', e => {
    if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y, dt = performance.now() - down.t; down = null;
    if (Math.hypot(dx, dy) > 8 || dt > 300) return;
    const now = performance.now();
    if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) { lastTap = null; zoomAt(e); return; }
    lastTap = { x: e.clientX, y: e.clientY, t: now };
    const p = pick(e); if (p) select(p.no, { fly: 'ifhidden' }); else if (S.sel && !isDesk()) { /* keep card */ }
  });
  if (!coarse) cv.addEventListener('pointermove', e => { if (e.buttons) { hoverOff(); return; } hoverEv = e; if (!hoverRaf) hoverRaf = requestAnimationFrame(hover); });
  cv.addEventListener('pointerleave', hoverOff);
  cv.addEventListener('wheel', () => endTour(), { passive: true });
  cv.addEventListener('keydown', e => {
    const k = e.key, step = 7 * Math.PI / 180;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) return; e.preventDefault(); endTour();
    const off = camera.position.clone().sub(controls.target), sp = new THREE.Spherical().setFromVector3(off);
    if (k === 'ArrowLeft') sp.theta -= step; if (k === 'ArrowRight') sp.theta += step;
    if (k === 'ArrowUp') sp.phi = clamp(sp.phi - step, .05, controls.maxPolarAngle); if (k === 'ArrowDown') sp.phi = clamp(sp.phi + step, .05, controls.maxPolarAngle);
    camera.position.copy(controls.target).add(off.setFromSpherical(sp)); controls.update(); req();
  });
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = $('#c').getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera); const h = ray.intersectObject(OBJ.plots, false)[0]; if (!h) return null;
  const idx = OBJ.plotGeom.attributes.aPlot.getX(h.face.a); return plots[Math.round(idx)];
}
function zoomAt(e) {
  const r = $('#c').getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
  const pt = new THREE.Vector3(); if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt)) return;
  const off = camera.position.clone().sub(controls.target).multiplyScalar(.45); if (off.length() < 14) off.setLength(14);
  flyTo({ pos: pt.clone().add(off), tgt: pt, polar: controls.maxPolarAngle * 180 / Math.PI }, 600);
}
let hoverEv = null, hoverRaf = 0, hoverNo = null;
function hover() {
  hoverRaf = 0; if (!hoverEv || tween || tour) return; const p = pick(hoverEv), tip = $('#tip');
  if (!p) { hoverOff(); return; }
  const r = $('#stage').getBoundingClientRect();
  tip.textContent = `${tl('plot', { no: p.no })} · ${cnt(p.cents)} · ${stLabel(p.status)}`;
  tip.style.transform = `translate(${hoverEv.clientX - r.left + 14}px, ${hoverEv.clientY - r.top + 14}px)`; tip.style.opacity = 1;
  $('#c').style.cursor = 'pointer'; hoverNo = p.no;
}
function hoverOff() { $('#tip').style.opacity = 0; $('#c').style.cursor = ''; hoverNo = null; }

/* ================= selection ================= */
let liftAnim = null;
function select(no, { fly = 'ifhidden', dur = 950 } = {}) {
  const p = byNo[no]; if (!p) return;
  const prev = S.sel ? byNo[S.sel] : null; S.sel = no;
  liftAnim = { t0: performance.now(), from: plots.map(q => q.lift), to: plots.map(q => q === p ? LIFT : 0) };
  $('#panel').classList.remove('peek'); ribbon(p); renderCard(); updateEnquire(); renderList(); setParam('plot', no);
  if (isPlan()) { P2.pending = true; if (!P2.touched) { P2.touched = true; const hn = $('#planHint'); if (hn) hn.hidden = true; } planPaint(); requestAnimationFrame(() => planFocus(p, fly === true)); req(); return; }
  if (fly === true) treesFor('plot'); else treesFor(null);
  requestAnimationFrame(() => {
    if (fly === true) { currentView = 'plot'; $$('.rail button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === 'plot'))); flyTo(plotPose(p), dur); }
    else if (fly === 'ifhidden' && !onScreen(p)) flyTo(plotPose(p), 850);
  });
  req();
}
function deselect() {
  if (!S.sel) return; S.sel = null; liftAnim = { t0: performance.now(), from: plots.map(q => q.lift), to: plots.map(() => 0) };
  OBJ.ribbon.visible = false; renderCard(); updateEnquire(); renderList(); setParam('plot', null); treesFor(null); planPaint(); req();
}
function onScreen(p) {
  const v = new THREE.Vector3(p.c.x, Y_PLOT, p.c.y).project(camera); let yMin = -.85, yMax = .85;
  if (!isDesk()) { const st = $('#stage').getBoundingClientRect(), pn = $('#panel').getBoundingClientRect(); const cover = Math.max(0, st.bottom - pn.top) / st.height; yMin = -1 + 2 * cover + .12; const tc = Math.max(0, $('#top').getBoundingClientRect().bottom - st.top) / st.height; yMax = 1 - 2 * tc - .1; if (yMin > yMax - .2) yMin = yMax - .2; }
  return v.z < 1 && Math.abs(v.x) < .85 && v.y > yMin && v.y < yMax;
}
function ribbon(p) {
  const o = inset(p.poly, -0.06), n = inset(p.poly, .2), gb = new GB(), y = Y_PLOT + LIFT + .012;
  for (let i = 0; i < o.length; i++) { const j = (i + 1) % o.length; gb.quad({ p: [o[i].x, y, o[i].y] }, { p: [o[j].x, y, o[j].y] }, { p: [n[j].x, y, n[j].y] }, { p: [n[i].x, y, n[i].y] }, UP); }
  OBJ.ribbon.geometry.dispose(); OBJ.ribbon.geometry = gb.geom(); OBJ.ribbon.visible = true;
}
function stepLift(now) {
  const k = clamp((now - liftAnim.t0) / 260, 0, 1), e = ease(k);
  plots.forEach((p, i) => p.lift = liftAnim.from[i] + (liftAnim.to[i] - liftAnim.from[i]) * e);
  buildInlays(); buildLabels(true);
  if (k >= 1) liftAnim = null;
}

/* ================= filters, list, counts ================= */
const faceWords = f => String(f || '').split(/[\s&-]+/).filter(Boolean);
function matches(p) {
  const f = S.filt;
  if (f.band.size && !f.band.has(p.band)) return false;
  if (FACING_ON && f.face.size) { const w = faceWords(p.facing); let ok = false; for (const v of f.face) { if (v === 'Corner' ? p.corner : (p.facing !== 'check' && w.includes(v))) ok = true; } if (!ok) return false; }
  if (f.avail && p.status !== 'available') return false;
  if (f.q && !p.no.startsWith(f.q.toUpperCase())) return false;
  return true;
}
const filtActive = () => S.filt.band.size || S.filt.face.size || S.filt.avail || S.filt.q;
function applyFilters() {
  const act = filtActive(); let n = 0, na = 0;
  for (const p of plots) { const m = !act || matches(p); p.dim = m ? 0 : 1; if (m && act) { n++; if (p.status === 'available') na++; } }
  recolour(false); renderList();
  const ml = $('#matchLine');
  if (!act) ml.textContent = '';
  else if (!n) ml.innerHTML = tl('noMatch', { wa: waLink(MSG.gen()) });
  else ml.textContent = tl('match', { n, na });
  const fc = S.filt.band.size + S.filt.face.size + (S.filt.avail ? 1 : 0); $('#filtBtn').innerHTML = fc ? `${tl('filters')} <em>${fc}</em>` : tl('filters');
  optCounts(); req();
}
function optCounts() {
  const base = p => !S.filt.avail || p.status === 'available';
  for (const k of Object.keys(BANDS)) $(`[data-n="${k}"]`).textContent = plots.filter(p => base(p) && p.band === k).length;
  for (const k of ['North', 'South', 'East', 'West']) $(`[data-n="${k}"]`).textContent = plots.filter(p => base(p) && p.facing !== 'check' && faceWords(p.facing).includes(k)).length;
  $('[data-n="Corner"]').textContent = plots.filter(p => base(p) && p.corner).length;
}
function counts() {
  const c = { available: 0, hold: 0, sold: 0 }; plots.forEach(p => c[p.status]++);
  $('#nA').textContent = c.available; $('#nH').textContent = c.hold; $('#nS').textContent = c.sold; $('#ctH').hidden = !c.hold;
}
function facingText(p) {
  if (p.facing === 'check') return tl('facing.check');
  const parts = [...new Set(String(p.facing).split(/\s*&\s*|\s*,\s*/).map(x => x.trim()).filter(Boolean))];
  const OPP = { North: 'South', South: 'North', East: 'West', West: 'East' };
  const opposite = parts.length === 2 && OPP[parts[0]] === parts[1], words = parts.map(w => DICT[LANG]['face.' + w] || w).join(', ');
  return opposite ? tl('twoRoads') + ' · ' + words : p.corner ? tl('corner') + ' · ' + words : words;
}
function renderList() {
  const act = filtActive();
  const RK = { available: 0, hold: 1, sold: 2 };
  const list = [...plots].sort((a, b) => act ? ((a.dim - b.dim) || natKey(a.no) - natKey(b.no)) : (RK[a.status] - RK[b.status]) || natKey(a.no) - natKey(b.no));
  const nOf = st => plots.filter(q => q.status === st).length; let lastSt = null; $('#list').classList.toggle('grouped', !act);
  $('#list').innerHTML = list.map(p => `${!act && p.status !== lastSt ? `<li class="sec">${tl('c.' + (lastSt = p.status))}<span>${nOf(p.status)}</span></li>` : ''}<li class="${p.dim ? 'dim' : ''}${p.no === S.sel ? ' on' : ''}"><button type="button" data-no="${p.no}" aria-label="${tl('listAria', { no: p.no, c: cents(p.cents), st: stLabel(p.status) })}"><span class="no ${p.status}">${p.no}</span><span class="tx"><b>${tl('plot', { no: p.no })}</b><span class="meta">${cnt(p.cents)}${FACING_ON ? ' · ' + (p.facing === 'check' ? tl('facing.check.short') : facingText(p)) : ''}</span></span><span class="st ${p.status}">${stLabel(p.status)}</span></button></li>`).join('');
}
function similar(p) {
  return plots.filter(q => q !== p && q.status === 'available' && q.band === p.band).map(q => ({ q, d: Math.hypot(q.c.x - p.c.x, q.c.y - p.c.y) })).sort((a, b) => a.d - b.d).slice(0, 4).map(x => x.q);
}

/* ================= card ================= */
function discSVG(p) {
  const s = suns.day, r = Math.PI / 180, sx = 32 + Math.sin(s.az * r) * 26, sy = 32 - Math.cos(s.az * r) * 26;
  const arrow = p.facing === 'check' ? '' : `<g transform="rotate(${p.bearing.toFixed(1)} 32 32)"><line x1="32" y1="32" x2="32" y2="12" stroke="var(--fg)" stroke-width="1.4"/><path d="M32 8 L35.5 14 L28.5 14 Z" fill="var(--fg)"/><line x1="24" y1="7" x2="40" y2="7" stroke="var(--gold)" stroke-width="2"/></g>`;
  return `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="var(--fg)" stroke-opacity=".3"/>
    <text x="32" y="4.6" text-anchor="middle" font-family="Anek Latin" font-weight="700" font-size="7" fill="var(--fg)">N</text>
    <line x1="32" y1="6" x2="32" y2="10" stroke="var(--fg)" stroke-width="1"/>${arrow}
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.2" fill="var(--gold)"/><circle cx="32" cy="32" r="1.6" fill="var(--fg)"/></svg>`;
}
let simOpen = false;
function renderCard() {
  const c = $('#card'), panel = $('#panel');
  if (!S.sel) { c.hidden = true; c.innerHTML = ''; panel.classList.remove('has-card'); simOpen = false; if (!isDesk() && tab !== 'plots') setTab('plots', { open: false }); return; }
  if (panel.classList.contains('peek')) return;
  const p = byNo[S.sel], sold = p.status === 'sold', sims = sold ? similar(p) : [];
  const I_X = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const I_CALL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6.6 3.5h2.6l1.4 4.1-2 1.4a11 11 0 0 0 6.4 6.4l1.4-2 4.1 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const I_SHARE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.5v11M8 7.5l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 11H6.5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 17.5 11h-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  c.innerHTML = `
    <div class="hd"><div><h2 class="num">${tl('plot', { no: p.no })}</h2>
      <p class="sub"><span class="pill ${p.status}"><i class="sw ${p.status}"></i>${stLabel(p.status)}</span><span>${cnt(p.cents)}</span></p></div>
      <button type="button" class="close" data-close aria-label="${tl('close')}">${I_X}</button></div>
    ${p.status === 'hold' ? `<p class="pline">${tl('st.line.hold')}</p>` : ''}
    <div class="actions">${sold ? `<button type="button" class="solid" data-sim aria-expanded="${simOpen}">${tl('simBtn')}</button>` : `<a class="solid" target="_blank" rel="noopener" href="${waLink(MSG.plot(p.no))}">${tl('wa.btn')}<small>${tl('vinod')}</small></a>`}
      <a class="sq" href="tel:+916363626204">${I_CALL}${tl('call')}</a><button type="button" class="sq" data-share>${I_SHARE}${tl('share')}</button></div>
    ${sold && simOpen ? `<div class="sims" id="sims">${sims.length ? `<p>${tl('simLead')}</p><div class="row">${sims.map(q => `<button type="button" data-go="${q.no}">${q.no}<small>${cnt(q.cents)}</small></button>`).join('')}</div>` : `<p>${tl('noMatch', { wa: waLink(MSG.gen()) })}</p>`}</div>` : ''}
    <div class="group">
      <div class="row"><div><p class="k">${tl('area')}</p><p class="v">${cnt(p.cents)}</p></div><p class="n">${tl('sqyd', { n: sqyd(p.cents) })}<br>${tl('sqft', { n: sqft(p.cents) })}</p></div>
      ${FACING_ON ? `<div class="row"><div><p class="k">${tl('facing')}</p><p class="v">${facingText(p)}</p></div></div>` : ''}
      ${sold ? '' : `<div class="row"><div><p class="k">${tl('price')}</p><p class="v">${tl('onReq')}</p></div></div>`}
    </div>
    ${FACING_ON && FACING_NOTE_ON ? `<p class="fnote">${tl('fnote')}</p>` : ''}`;
  c.hidden = false; panel.classList.add('has-card'); panel.classList.remove('open');
  if (isDesk()) c.scrollIntoView({ block: 'nearest' }); else panel.scrollTop = 0;
}
function updateEnquire() {
  const e = $('#enquire'), p = S.sel ? byNo[S.sel] : null;
  // one Enquire element at a time: the card carries it while a plot is open on phones
  e.style.display = p ? 'none' : '';
  e.href = p && p.status !== 'sold' ? waLink(MSG.plot(p.no)) : waLink(MSG.gen());
  e.querySelector('.e1').textContent = p && p.status !== 'sold' ? tl('wa.plotBtn', { no: p.no }) : tl('wa.btn');
  if (p) document.documentElement.style.setProperty('--enqH', '0px'); else document.documentElement.style.removeProperty('--enqH'); resize();
}

/* ================= amenities + nearby ================= */
// Facts: amenities from PRID's brochure (facts.json). Distances = road distance from the gate
// (owner pin 14.73158, 78.52401), checked 10 Dec 2026; flyover, temple and JSW from PRID.
const INFRA = [['road', 'i.road', 'i.road.s'], ['drain', 'i.drain', ''], ['bolt', 'i.bolt', ''], ['drop', 'i.drop', '']];
const AMEN = [['arch', 'i.arch', 'i.arch.s'], ['wall', 'i.wall', 'i.wall.s'], ['solar', 'i.solar', ''], ['tree', 'i.tree', 'i.tree.s']];
const LANDMARKS = [   // image, name, kind, distance (text key or km), extra class
  ['lm-flyover.webp', 'lm.fly', 'lm.fly.s', 'lm.fly.d', ''],
  ['lm-temple.webp', 'lm.temple', 'lm.temple.s', 'lm.temple.d', ''],
  ['lm-rtpp.webp', 'lm.rtpp', 'lm.rtpp.s', 9, ''],
  ['jsw-logo.svg', 'lm.jsw', 'lm.jsw.s', 10, 'jsw'],
];
const NEAR = [
  ['n.town', [['tree', 'nat', 'n.park', 'n.park.s', 3.1], ['post', 'civ', 'n.post', 'n.post.s', 3.2]]],
  ['n.go', [['train', 'tr', 'n.rail', 'n.rail.s', 4.3], ['bus', 'tr', 'n.bus', 'n.bus.s', 5.7], ['plane', 'tr', 'n.air', 'n.air.s', 45]]],
];
const dist = d => typeof d === 'number' ? tl('km', { n: d }) : tl(d);
const ico = (id, cls = 'ic') => `<svg class="${cls}" width="20" height="20" aria-hidden="true"><use href="#i-${id}"/></svg>`;
function renderInfo() {
  const row = ([i, t, sub]) => `<li class="tile"><span class="tv"><img src="assets/am-${i}.webp" alt="" width="120" height="84"></span><b>${tl(t)}</b>${sub ? `<span>${tl(sub)}</span>` : ''}</li>`;
  $('#infraList').innerHTML = INFRA.map(row).join('');
  $('#amenList').innerHTML = AMEN.map(row).join('');
  const feat = LANDMARKS.map(([img, t, sub, d, k]) => `<div class="feat${k ? ' ' + k : ''}"><span class="fv"><img src="assets/${img}" alt="" width="88" height="64"></span><span class="gt"><b>${tl(t)}</b><span>${tl(sub)}</span><em class="fd">${dist(d)}</em></span></div>`).join('');
  $('#nearList').innerHTML = `<h2 class="lh">${tl('landmarks')}</h2>${feat}` + NEAR.map(([h, items]) => `<h2 class="lh">${tl(h)}</h2><ul class="grp near">${items.map(([i, c, t, sub, d]) =>
    `<li><span class="gi c-${c}">${ico(i)}</span><span class="gt"><b>${tl(t)}</b><span>${tl(sub)}</span></span><span class="gd">${dist(d)}</span></li>`).join('')}</ul>`).join('');
}
let tab = 'plots';
function setTab(t, { open = true } = {}) {
  if (!['plots', 'site', 'near'].includes(t)) t = 'plots';
  tab = t;
  document.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $('#tabPlots').hidden = t !== 'plots'; $('#tabSite').hidden = t !== 'site'; $('#tabNear').hidden = t !== 'near';
  $('#panel').dataset.tab = t;
  setParam('tab', t === 'plots' ? null : t);
  if (t !== 'plots' && open) openSheet(true);
  $('#panel').scrollTop = 0;
}

/* ================= UI wiring ================= */
// Phone sheet: swipe down (from the top of the sheet, or anywhere once the list is scrolled to the top) collapses it,
// swipe up on the collapsed sheet opens it, and a tap on the map collapses an open sheet.
function sheetGestures() {
  const p = $('#panel'); let y0 = null, top0 = 0, fromHead = false;
  p.addEventListener('touchstart', e => { if (isDesk() || p.classList.contains('has-card')) { y0 = null; return; } y0 = e.touches[0].clientY; top0 = p.scrollTop; fromHead = !!e.target.closest('.grab,.counts'); }, { passive: true });
  p.addEventListener('touchend', e => {
    if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null;
    const open = p.classList.contains('open');
    if (open && dy > 60 && (fromHead || (top0 <= 0 && p.scrollTop <= 0))) openSheet(false);
    else if (!open && dy < -40) openSheet(true);
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    if (isDesk() || !p.classList.contains('open') || p.classList.contains('has-card')) return;
    if (e.target.closest('#stage,#plan') && !e.target.closest('button,#top,.mapctl,.sheetbar')) openSheet(false);
  }, true);
}
function openSheet(on) { const p = $('#panel'); if (isDesk()) return; p.classList.toggle('open', on); if (!on) p.scrollTop = 0; $('#grab').setAttribute('aria-expanded', String(on)); if (!on && tab !== 'plots') setTab('plots', { open: false }); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }
function msg(t) { $('#qmsg').textContent = t; }
function setParam(k, v) { const u = new URL(location.href); if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v); history.replaceState(null, '', u); }
function railCue() { const r = $('.rail'), w = $('#railwrap'); if (r && w) w.classList.toggle('more', r.scrollLeft + r.clientWidth < r.scrollWidth - 6); }
function initUI() {
  $('.rail').addEventListener('scroll', railCue, { passive: true }); addEventListener('resize', railCue); setTimeout(railCue, 0);
  if (!FACING_ON) $('#facingSet').hidden = true;
  renderInfo(); document.querySelectorAll('.teaser').forEach(b => b.addEventListener('click', () => setTab(b.dataset.go)));
  sheetGestures(); $('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });
  if (qs.get('tab')) setTab(qs.get('tab'), { open: !qs.get('plot') });
  $('#pals').innerHTML = PALETTES.map(p => `<button type="button" data-p="${p.id}" aria-pressed="false"><span class="s" style="background:linear-gradient(135deg,${p.swatch[0]} 0 58%,${p.swatch[1]} 58%)"></span>${p.name}</button>`).join('');
  $('#pals').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; S.palId = b.dataset.p; pal = resolvePalette(S.palId, S.mode); applyPalette(); });
  $$('.modes button').forEach(b => b.addEventListener('click', () => { S.mode = b.dataset.mode; pal = resolvePalette(S.palId, S.mode); applyPalette(); setParam('mode', S.mode === 'evening' ? 'evening' : null); }));
  $('#sceneBtn').addEventListener('click', () => { const s = $('#scene'), on = s.hidden; s.hidden = !on; $('#sceneBtn').setAttribute('aria-expanded', String(on)); });
  $('.rail').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
  $('#northUp').addEventListener('click', () => { northUp = !northUp; $('#northUp').setAttribute('aria-pressed', String(northUp)); setView('plan'); });
  $('#grab').addEventListener('click', () => { const p = $('#panel'); if (p.classList.contains('has-card')) { deselect(); return; } openSheet(!p.classList.contains('open')); });
  $('#filtBtn').addEventListener('click', () => {
    const f = $('#filters'), p = $('#panel');
    const on = (!isDesk() && !p.classList.contains('open')) ? true : f.hidden; // collapsed sheet: open it with filters showing
    f.hidden = !on; $('#filtBtn').setAttribute('aria-expanded', String(on)); if (on) openSheet(true);
  });
  $('#filters').addEventListener('click', e => {
    const b = e.target.closest('.opts button'); if (!b) return; const g = b.parentElement.dataset.group, set = S.filt[g], v = b.dataset.v;
    if (set.has(v)) set.delete(v); else set.add(v); b.setAttribute('aria-pressed', String(set.has(v))); applyFilters();
  });
  $('#availOnly').addEventListener('click', e => { S.filt.avail = !S.filt.avail; e.currentTarget.setAttribute('aria-pressed', String(S.filt.avail)); applyFilters(); });
  $('#clearF').addEventListener('click', () => { S.filt.band.clear(); S.filt.face.clear(); S.filt.avail = false; $$('.opts button').forEach(b => b.setAttribute('aria-pressed', 'false')); $('#availOnly').setAttribute('aria-pressed', 'false'); applyFilters(); });
  const q = $('#q');
  q.addEventListener('focus', () => openSheet(true));
  q.addEventListener('input', () => { S.filt.q = q.value.trim().replace(/^plot\s*/i, ''); msg(''); const ex = byNo[S.filt.q.toUpperCase()]; applyFilters(); if (ex && S.filt.q.length >= String(ex.no).length && !plots.some(p => p !== ex && p.no.startsWith(ex.no))) select(ex.no, { fly: true }); });
  q.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return; const v = S.filt.q.toUpperCase(); if (!v) return;
    if (byNo[v]) { select(v, { fly: true }); q.blur(); } else msg(tl('noPlot', { no: q.value.trim() }));
  });
  $('#list').addEventListener('click', e => { const b = e.target.closest('[data-no]'); if (b) select(b.dataset.no, { fly: true }); });
  $('#card').addEventListener('click', async e => {
    if (e.target.closest('[data-close]')) { deselect(); return; }
    if (e.target.closest('[data-sim]')) { simOpen = !simOpen; renderCard(); return; }
    const go = e.target.closest('[data-go]'); if (go) { simOpen = false; select(go.dataset.go, { fly: true }); return; }
    if (e.target.closest('[data-share]')) {
      const no = S.sel, url = location.origin + location.pathname + '?plot=' + encodeURIComponent(no);
      if (navigator.share && coarse) { try { await navigator.share({ title: tl('shareTitle', { no }), text: tl('shareText', { no }), url }); return; } catch (err) { if (err && err.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); } catch (err) { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e2) { } t.remove(); }
      toast(tl('copied', { no }));
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); setTab('plots', { open: false }); openSheet(true); q.focus(); }
    if (e.key === 'Escape') { if (tour) endTour(); else if (!$('#scene').hidden) { $('#scene').hidden = true; $('#sceneBtn').setAttribute('aria-expanded', 'false'); } else if (S.sel) deselect(); else openSheet(false); }
  });
  $('#fpsX').addEventListener('click', () => { $('#fpsWarn').hidden = true; fpsDismissed = true; });
  $('#fpsLink').addEventListener('click', e => { e.preventDefault(); $('#fpsWarn').hidden = true; fpsDismissed = true; setMode('plan'); });
  $('#modebar').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); });
  addEventListener('resize', () => { updateEnquire(); });
  counts(); optCounts(); renderList(); updateEnquire(); liveLine(); setParam('plot', qs.get('plot'));
}

/* ================= HTML chips (L2) ================= */
const chipPool = new Map();
function chips() {
  const host = $('#chips'), W = host.clientWidth, H = host.clientHeight, items = [];
  if (S.sel) { const p = byNo[S.sel]; items.push({ id: 'sel', pr: 0, html: `<b>${tl('plot', { no: p.no })}</b> · ${cnt(p.cents)}`, cls: 'chip sel', x: p.c.x, y: Y_PLOT + LIFT + 1.2, z: p.c.y }); }
  if (filtActive()) {
    const rank = { available: 1, hold: 2, sold: 3 };
    plots.filter(p => !p.dim && p.no !== S.sel).sort((a, b) => rank[a.status] - rank[b.status]).slice(0, 20)
      .forEach(p => items.push({ id: 'p' + p.no, pr: rank[p.status], html: p.no, cls: 'chip', x: p.c.x, y: Y_PLOT + .6, z: p.c.y }));
  }
  if (SITE) {   // road name on the road in front of the venue: whichever side of the arch has room on screen
    const { A, eDir, nOut, aT, B, ei } = SITE, L = Math.hypot(B[(ei + 1) % B.length].x - B[ei].x, B[(ei + 1) % B.length].y - B[ei].y);
    let best = null;
    for (const sd of [-1, 1]) {
      const t = Math.min(34, (sd < 0 ? aT : L - aT) * .6), x = A.x + eDir.x * t * sd + nOut.x * 6.5, z = A.y + eDir.y * t * sd + nOut.y * 6.5;
      tmpV.set(x, 1, z).project(camera); const sx = (tmpV.x + 1) / 2 * W, sy = (1 - tmpV.y) / 2 * H, room = Math.min(sx - 80, W - 80 - sx, sy - 40, H - sy);
      if (!best || room > best.room) best = { room, x, z };
    }
    items.push({ id: 'road', pr: 3, html: tl('road'), cls: 'chip lm road', x: best.x, y: 1, z: best.z, below: true });
  }
  for (const l of landmarks.slice(0, 12)) items.push({ id: 'l' + l.name, pr: 4, html: DICT[LANG]['env.' + l.name] || l.name, cls: 'chip lm', x: l.x, y: (l.y || 0) + 6, z: l.z });
  const placed = [], seen = new Set(), st0 = host.getBoundingClientRect();
  const vw = $('#views').getBoundingClientRect(), topCut = isDesk() ? 4 : Math.max($('#top').getBoundingClientRect().bottom, vw.height ? vw.bottom : 0) - st0.top + 4, botCut = isDesk() ? 4 : 22;
  items.sort((a, b) => a.pr - b.pr);
  for (const it of items) {
    let el = chipPool.get(it.id); if (!el) { el = document.createElement('div'); host.appendChild(el); chipPool.set(it.id, el); }
    if (el._h !== it.html) { el.innerHTML = it.html; el._h = it.html; } el.className = it.cls; seen.add(it.id);
    tmpV.set(it.x, it.y, it.z).project(camera);
    const x = (tmpV.x + 1) / 2 * W, y = (1 - tmpV.y) / 2 * H;
    if (tmpV.z > 1 || x < -40 || x > W + 40 || y < 0 || y > H + 20) { el.style.opacity = 0; continue; }
    const w = el.offsetWidth || 40, h = el.offsetHeight || 20, rect = it.below ? { l: x - w / 2, r: x + w / 2, t: y - 2, b: y + h - 2 } : { l: x - w / 2, r: x + w / 2, t: y - h - 7, b: y };
    const hit = rect.l < 4 || rect.r > W - 4 || rect.t < topCut || rect.b > H - botCut || placed.some(q => !(rect.r < q.l || rect.l > q.r || rect.b < q.t || rect.t > q.b));   // never show a chip cut by the frame
    el.style.transform = it.below ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -2px)` : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) translateY(-7px)`;
    el.style.opacity = hit ? 0 : 1; if (!hit) placed.push(rect);
  }
  for (const [id, el] of chipPool) if (!seen.has(id)) { el.remove(); chipPool.delete(id); }
}

/* ================= loop ================= */
const needle = () => $('#needle');
function frame() {
  if (pal && scene.fog) { const d = camera.position.distanceTo(controls.target), k = Math.max(1, d / 650); scene.fog.near = pal.fog.near * k; scene.fog.far = pal.fog.far * k; }   // distant views stay clear
  buildLabels(false);
  const f = new THREE.Vector3(); camera.getWorldDirection(f); const v = viewUp2();
  const right = { x: -v.y, y: v.x }, n = { x: 0, y: -1 }; const ang = Math.atan2(n.x * right.x + n.y * right.y, n.x * v.x + n.y * v.y) * 180 / Math.PI;
  needle().style.transform = `rotate(${ang.toFixed(1)}deg)`;
  chips();
}
function renderNow() { renderer.render(scene, camera); }
/* frame-rate watchdog: armed 2 s after the reveal (and after the tab comes back), samples only frames
   that follow another active frame (camera moving), ignores stalls > 0.5 s (decode, shader compile),
   and warns only when the median over >= 4 s of motion is under 20 fps. Desktops are called "This device". */
let fpsD = [], fpsSum = 0, fpsDismissed = false, fpsArmAt = Infinity, lastActive = 0;
const fpsReset = () => { fpsD = []; fpsSum = 0; lastActive = 0; };
function fpsArm(ms = 2000) { fpsReset(); fpsArmAt = performance.now() + ms; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { fpsReset(); fpsArmAt = Infinity; } else fpsArm(); });
function fpsSample(now) {
  if (fpsDismissed || document.hidden || navigator.webdriver || now < fpsArmAt) { lastActive = 0; return; }
  if (lastActive) {
    const d = now - lastActive;
    if (d < 500) { fpsD.push(d); fpsSum += d; while (fpsSum - fpsD[0] >= 4000) fpsSum -= fpsD.shift(); }
    if (fpsSum >= 3900 && fpsD.length > 8) {
      const m = [...fpsD].sort((a, b) => a - b)[fpsD.length >> 1];
      if (m > 50) {
        const desk = !matchMedia('(pointer: coarse)').matches || innerWidth >= 1024;
        $('#fpsWho').textContent = tl(desk ? 'fps.device' : 'fps.phone'); $('#fpsWarn').hidden = false; fpsDismissed = true;
      }
    }
  }
  lastActive = now;
}
function loop(now) {
  requestAnimationFrame(loop);
  let active = false;
  if (tween) { stepTween(now); active = true; }
  if (tour) { stepTour(now); active = true; }
  if (fade) { stepFade(now); active = true; }
  if (liftAnim) { stepLift(now); active = true; }
  if (treeAnim) { stepTrees(now); active = true; }
  if (controls.enabled && controls.update()) active = true;
  if (active || needs) {
    needs = false; frame(); renderNow();
    if (active) fpsSample(now); else lastActive = 0;
  } else lastActive = 0;
}

/* ================= 2D site plan (same data, same selection) =================
   Drawn from the traced layout in world metres. Turned so the entrance sits at the bottom (portrait)
   or on the left (landscape); the north arrow shows the true north. Tap a plot, drag to move, pinch or scroll to zoom. */
const P2 = { built: false, rot: 0, land: null, vb: null, fit: null, pl: [], tx: [], anim: null, pending: false, touched: false };
const SVGNS = 'http://www.w3.org/2000/svg';
const isPlan = () => document.body.classList.contains('m-plan');
const p2r = q => { const c = Math.cos(P2.rot), s = Math.sin(P2.rot); return { x: q.x * c - q.y * s, y: q.x * s + q.y * c }; };
const p2d = P => 'M' + P.map(q => { const r = p2r(q); return r.x.toFixed(2) + ' ' + r.y.toFixed(2); }).join('L') + 'Z';
const svgEl = (tag, at, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
function uprightDeg(v) { let a = Math.atan2(v.y, v.x) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180; return a; }

function planBuild() {
  const host = $('#plan'), box = host.getBoundingClientRect();
  const land = box.width > box.height * 1.05;
  const { B, A, aW, nOut, eDir, ei } = SITE;
  const target = land ? { x: 1, y: 0 } : { x: 0, y: -1 };            // avenue runs up (phone) or right (wide screens)
  P2.rot = Math.atan2(target.y, target.x) - Math.atan2(aW.y, aW.x); P2.land = land;
  host.innerHTML = '';
  const svg = svgEl('svg', { class: 'map', role: 'img', 'aria-label': tl('planAria'), 'data-i18n-aria': 'planAria' }, host);
  const g = svgEl('g', {}, svg);
  // main road outside the arch wall, carried past both corners
  const e0 = B[ei], e1 = B[(ei + 1) % B.length], ext = 70, r0 = 2.5, r1 = 10.5;
  const a0 = { x: e0.x - eDir.x * ext, y: e0.y - eDir.y * ext }, a1 = { x: e1.x + eDir.x * ext, y: e1.y + eDir.y * ext };
  const off = (p, d) => ({ x: p.x + nOut.x * d, y: p.y + nOut.y * d });
  svgEl('path', { class: 'road', d: p2d([off(a0, r0), off(a1, r0), off(a1, r1), off(a0, r1)]) }, g);
  svgEl('path', { class: 'roadedge', d: p2d([off(a0, r0), off(a1, r0)]).replace('Z', '') }, g);
  svgEl('path', { class: 'roadedge', d: p2d([off(a0, r1), off(a1, r1)]).replace('Z', '') }, g);
  svgEl('path', { class: 'cl', d: p2d([off(a0, (r0 + r1) / 2), off(a1, (r0 + r1) / 2)]).replace('Z', '') }, g);
  // site (the internal roads are the site ground between plots) + compound wall
  svgEl('path', { class: 'site', d: p2d(B) }, g);
  // plots
  P2.pl = []; P2.tx = [];
  for (const p of plots) {
    const path = svgEl('path', { class: 'pl', d: p2d(p.poly), 'data-no': p.no }, g);
    const c = p2r(p.c), fs = clamp(Math.sqrt(Math.abs(area(p.poly))) * .34, 2.4, 4.4);
    const t = svgEl('text', { class: 'pn', x: c.x.toFixed(2), y: c.y.toFixed(2), 'font-size': fs.toFixed(2) }, g); t.textContent = p.no;
    P2.pl[p.i] = path; P2.tx[p.i] = t;
  }
  // entrance arch on the wall line + labels
  const gw = 13.5 / 2, ga = { x: A.x - eDir.x * gw, y: A.y - eDir.y * gw }, gb = { x: A.x + eDir.x * gw, y: A.y + eDir.y * gw };
  svgEl('path', { class: 'gate', d: p2d([off(ga, -1.4), off(gb, -1.4), off(gb, 2.2), off(ga, 2.2)]) }, g);
  const roadMid = p2r(off({ x: (e0.x + e1.x) / 2 + eDir.x * 0, y: (e0.y + e1.y) / 2 }, (r0 + r1) / 2));
  const edgeV = p2r(eDir), ang = uprightDeg(edgeV);
  // road name away from the arch so the two labels never touch
  const L = Math.hypot(e1.x - e0.x, e1.y - e0.y), aT = SITE.aT;
  const rl = svgEl('text', { class: 'rlab', 'data-i18n': 'road' }, g); rl.textContent = tl('road');
  const glt = svgEl('text', { class: 'glab', 'data-i18n': 'entrance' }, g); glt.textContent = tl('entrance');
  P2.lab = { e0, eDir, nOut, aT, L, ext, r0, r1, ang, rl, glt, dir: (aT + ext) > (L + ext - aT) ? -1 : 1 };
  void roadMid;
  // fixed sheet furniture
  host.insertAdjacentHTML('beforeend', `<div class="mapctl">
      <button type="button" id="zIn" aria-label="${tl('zin')}" data-i18n-aria="zin"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>
      <button type="button" id="zOut" aria-label="${tl('zout')}" data-i18n-aria="zout"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 10h12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>
      <button type="button" id="fitBtn" aria-label="${tl('fit')}" title="${tl('fitT')}" data-i18n-aria="fit" data-i18n-title="fitT"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </div>
    <div class="p2n" role="img" aria-label="${tl('northArrow')}" data-i18n-aria="northArrow"><svg width="44" height="44" viewBox="0 0 40 40" aria-hidden="true"><g id="p2north" transform="rotate(0 20 20)"><path d="M20 6 L24 20 L16 20 Z" fill="#D9402F"/><path d="M20 34 L24 20 L16 20 Z" fill="#B9B9BF"/></g><text x="20" y="3" text-anchor="middle" dominant-baseline="central" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="0" fill="var(--fg)" id="p2n">N</text></svg></div>
    <div class="sheetbar"><div class="nscale"><svg id="scaleSvg" width="96" height="20" aria-hidden="true"></svg></div><div class="legend"><span><i class="a"></i><b data-i18n="c.available">${tl('c.available')}</b></span><span><i class="s"></i><b data-i18n="c.sold">${tl('c.sold')}</b></span><span id="lgH"><i class="h"></i><b data-i18n="c.hold">${tl('c.hold')}</b></span></div></div>`);
  const zoomBy = k => { const v = P2.vb, fw = P2.fit.w, nw = clamp(v.w * k, fw / 9, fw * 1.25), nh = nw * v.h / v.w, cx = v.x + v.w / 2, cy = v.y + v.h / 2; planAnimate({ x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh }, 300); };
  $('#zIn').addEventListener('click', () => zoomBy(1 / 1.6)); $('#zOut').addEventListener('click', () => zoomBy(1.6));
  const nv = p2r({ x: 0, y: -1 }), nd = Math.atan2(nv.x, -nv.y) * 180 / Math.PI;
  $('#p2north').setAttribute('transform', `rotate(${nd.toFixed(1)} 20 20)`);
  const nr = 15.5, nx = 20 + Math.sin(nd * Math.PI / 180) * nr, ny = 20 - Math.cos(nd * Math.PI / 180) * nr;
  $('#p2n').setAttribute('x', nx.toFixed(1)); $('#p2n').setAttribute('y', ny.toFixed(1));
  $('#fitBtn').addEventListener('click', () => planFit(false));
  // bounds for "whole site"
  const pts = [...B, off(a0, r1), off(a1, r1), off(A, r1 + 9)].map(p2r);
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  P2.bounds = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  P2.svg = svg; P2.built = true;
  planInput(host);
  planPaint();
}
function planAspect() { const r = $('#plan').getBoundingClientRect(); return { w: r.width || 1, h: r.height || 1, r }; }
// room the floating cards take over the plan: title card + switch on top, legend and sheet edge below
function planPads() {
  const r = $('#plan').getBoundingClientRect(), mb = $('#modebar').getBoundingClientRect();
  const hint = 0, top = Math.max(20, mb.bottom - r.top + 14 + hint), bot = isDesk() ? 70 : 84;
  return { top, bot };
}
function planFitBox() {
  const { w, h } = planAspect(), b = P2.bounds, padX = 16, { top: padTop, bot: padBot } = planPads();
  const kx = (b.x1 - b.x0) / Math.max(40, w - padX * 2), ky = (b.y1 - b.y0) / Math.max(40, h - padTop - padBot), k = Math.max(kx, ky);
  const vw = w * k, vh = h * k, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2 + (padBot - padTop) / 2 * k;
  return { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh };
}
function planApply() {
  const v = P2.vb; P2.svg.setAttribute('viewBox', `${v.x.toFixed(3)} ${v.y.toFixed(3)} ${v.w.toFixed(3)} ${v.h.toFixed(3)}`);
  // scale bar: a round length 50–110 px long
  const { w } = planAspect(), mpp = v.w / w; let len = 5;
  for (const L of [5, 10, 20, 25, 50, 100, 200]) { if (L / mpp >= 50) { len = L; break; } len = L; }
  planLabels(mpp);
  P2.svg.classList.toggle('far', 3.2 / mpp < 9);   // plot numbers only once they can be read
  const px = len / mpp, s = $('#scaleSvg'); if (!s) return;
  
  s.innerHTML = `<path d="M3 11v5h${px.toFixed(1)}v-5" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M3 11v5h${px.toFixed(1)}v-5" fill="none" stroke="#3A3A3C" stroke-width="1.6"/>
    <text x="${(3 + px + 6).toFixed(1)}" y="13.5" dominant-baseline="central" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-weight="600" font-size="11.5" fill="#3A3A3C" stroke="#fff" stroke-width="3" paint-order="stroke">${len} m</text>`; s.setAttribute('width', (Math.ceil(px) + 56).toString());
}
function planLabels(mpp) {
  const B = P2.lab; if (!B) return;
  const at = (t, d) => p2r({ x: B.e0.x + B.eDir.x * t + B.nOut.x * d, y: B.e0.y + B.eDir.y * t + B.nOut.y * d });
  const put = (el, t, d, fs) => { const q = at(t, d); el.setAttribute('x', q.x.toFixed(2)); el.setAttribute('y', q.y.toFixed(2)); el.setAttribute('font-size', fs.toFixed(2)); el.setAttribute('transform', `rotate(${B.ang.toFixed(2)} ${q.x.toFixed(2)} ${q.y.toFixed(2)})`); };
  const band = B.r1 - B.r0, fsR = Math.max(3.1, 12 * mpp), fsG = Math.max(3.4, 12.5 * mpp);
  const te = LANG === 'te', hk = te ? .95 : .62;                                     // Telugu glyphs stand taller (vowel signs above and below)
  const fits = fsR * (te ? 1.5 : 1.05) <= band, dR = fits ? (B.r0 + B.r1) / 2 : B.r1 + 1.5 + fsR * hk;
  put(B.rl, B.L / 2, dR, fsR);                                                         // road name: centred on the venue frontage
  put(B.glt, B.aT, (fits ? B.r1 : dR + fsR * (te ? .8 : .5)) + 1.5 + fsG * hk, fsG);  // entrance: further out, never on top of the road name
}
function planAnimate(to, dur = 520) {
  if (reduced || !P2.vb) { P2.vb = to; planApply(); return; }
  const from = { ...P2.vb }, t0 = performance.now();
  cancelAnimationFrame(P2.anim);
  const step = now => { const k = ease(clamp((now - t0) / dur, 0, 1)); P2.vb = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k }; planApply(); if (k < 1) P2.anim = requestAnimationFrame(step); };
  P2.anim = requestAnimationFrame(step);
}
function planFit(instant) { P2.fit = planFitBox(); if (instant || !P2.vb) { P2.vb = { ...P2.fit }; planApply(); } else planAnimate(P2.fit); }
// bring a plot into the part of the plan the plot card does not cover
function planFocus(p, zoom) {
  if (!P2.built || !p) return;
  const { w, h, r } = planAspect(), v = P2.vb, c = p2r(p.c);
  const pan = $('#panel').getBoundingClientRect(), pp = planPads(), visBot = isDesk() ? r.bottom - pp.bot : Math.min(r.bottom - pp.bot, pan.top - 12), visTop = r.top + pp.top;
  const vh = Math.max(80, visBot - visTop), cyPx = visTop - r.top + vh / 2;
  let nw = v.w; if (zoom) nw = Math.min(v.w, P2.fit.w / 2.4);
  const nh = nw * h / w;
  const sx = r.left + (c.x - v.x) / v.w * w, sy = r.top + (c.y - v.y) / v.h * h;
  if (!zoom && sx > r.left + 30 && sx < r.right - 30 && sy > visTop + 10 && sy < visBot - 10) return;   // already in view
  planAnimate({ x: c.x - nw / 2, y: c.y - cyPx / h * nh, w: nw, h: nh }, 650);
}
function planPaint() {
  if (!P2.built) return;
  for (const p of plots) {
    const cls = `${p.status}${p.dim ? ' dim' : ''}${p.no === S.sel ? ' on' : ''}`;
    P2.pl[p.i].setAttribute('class', 'pl ' + cls); P2.tx[p.i].setAttribute('class', 'pn ' + cls);
  }
  const lh = $('#lgH'); if (lh) lh.hidden = !plots.some(p => p.status === 'hold');
}
function planInput(host) {
  const ptrs = new Map(); let downNo = null, moved = 0, last = null;
  const world = (cx, cy) => { const { w, h, r } = planAspect(), v = P2.vb; return { x: v.x + (cx - r.left) / w * v.w, y: v.y + (cy - r.top) / h * v.h }; };
  const zoomAt = (cx, cy, k) => {
    const { w, h, r } = planAspect(), v = P2.vb, fw = P2.fit.w;
    const nw = clamp(v.w * k, fw / 9, fw * 1.25), nh = nw * h / w, wp = world(cx, cy);
    P2.vb = { x: wp.x - (cx - r.left) / w * nw, y: wp.y - (cy - r.top) / h * nh, w: nw, h: nh }; planApply();
  };
  const hint = () => { if (!P2.touched) { P2.touched = true; const e = $('#planHint'); if (e) e.hidden = true; } };
  host.addEventListener('pointerdown', e => {
    if (e.target.closest('button,.sheetbar,.mapctl,.p2n')) return;
    cancelAnimationFrame(P2.anim);
    host.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { const t = e.target.closest('[data-no]'); downNo = t ? t.dataset.no : null; moved = 0; }
    else downNo = null;
    last = null;
  });
  host.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6) { host.classList.add('drag'); const { w, h } = planAspect(); P2.vb.x -= dx / w * P2.vb.w; P2.vb.y -= dy / h * P2.vb.h; planApply(); hint(); }
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (last) { const { w, h } = planAspect(); P2.vb.x -= (m.x - last.m.x) / w * P2.vb.w; P2.vb.y -= (m.y - last.m.y) / h * P2.vb.h; zoomAt(m.x, m.y, last.d / Math.max(1, d)); }
      last = { d, m }; moved = 99; hint();
    }
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); last = null; host.classList.remove('drag');
    if (!ptrs.size && moved <= 6 && downNo) { const no = downNo; downNo = null; hint(); if (S.sel === no) deselect(); else select(no, { fly: false }); }
  };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(P2.anim); zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0016))); hint(); }, { passive: false });
  host.addEventListener('pointerover', e => { const t = e.target.closest('[data-no]'); if (!t || ptrs.size || coarse) return; const p = byNo[t.dataset.no], tp = $('#tip'); tp.textContent = `${tl('plot', { no: p.no })} · ${cnt(p.cents)} · ${stLabel(p.status)}`; tp.style.opacity = 1; });
  host.addEventListener('pointermove', e => { if (coarse) return; const tp = $('#tip'); if (!e.target.closest('[data-no]')) { tp.style.opacity = 0; return; } const r = $('#stage').getBoundingClientRect(); tp.style.left = (e.clientX - r.left + 14) + 'px'; tp.style.top = (e.clientY - r.top + 14) + 'px'; });
  host.addEventListener('pointerleave', () => { $('#tip').style.opacity = 0; });
  new ResizeObserver(() => {
    if (!isPlan()) return;
    const { w, h } = planAspect(), land = w > h * 1.05;
    if (land !== P2.land) { P2.built = false; planBuild(); planFit(true); if (S.sel) planFocus(byNo[S.sel], false); return; }
    const oldFit = P2.fit, v = P2.vb; P2.fit = planFitBox();
    if (!v || !oldFit) { planFit(true); return; }
    const k = v.w / oldFit.w, cx = v.x + v.w / 2, cy = v.y + v.h / 2, nw = P2.fit.w * k, nh = nw * h / w;
    P2.vb = { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh }; planApply();
  }).observe(host);
}
function setMode(m) {
  const plan = m === 'plan';
  document.body.classList.toggle('m-plan', plan);
  $$('#modebar [data-m]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === m)));
  $('#tip').style.opacity = 0;
  if (plan) {
    endTour(); $('#plan').hidden = false;
    if (!P2.built) planBuild();
    planFit(true); planPaint();
    if (S.sel) requestAnimationFrame(() => planFocus(byNo[S.sel], true));
  } else {
    $('#plan').hidden = true; resize();
    if (S.sel && P2.pending) { treesFor('plot'); currentView = 'plot'; flyTo(plotPose(byNo[S.sel]), 900); }
    P2.pending = false; req();
  }
  setParam('view', plan ? null : '3d');
}

// debug/QA hook (read-only)
window.__mythri = { get state() { return { sel: S.sel, pal: pal?.id, mode: pal?.mode, liveOk: S.liveOk, view: currentView, tour: !!tour, plots: plots.length }; }, select: no => select(no, { fly: true }), statusOf: no => byNo[no]?.status, info: () => renderer.info.render, site: () => ({ A: SITE.A, aW: SITE.aW, nOut: SITE.nOut, glb: SITEGLB ? SITEGLB.matched : 0, glbOn: !!S.glb, cam: camera.position.toArray().map(v => +v.toFixed(1)), fov: camera.fov }) };

applyStatic();
document.getElementById('lang').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
boot().catch(err => { console.error(err); showNoGL(); });
