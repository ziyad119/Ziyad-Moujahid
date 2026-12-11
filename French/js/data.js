/* Shared data for the French Crepes site.
   The public site reads it, the staff area (/admin/) edits it.
   Storage: the browser's localStorage. To share changes across devices,
   connect a small backend (e.g. Supabase) later: only load/save below change. */
const FC_KEY = "fc_site_data_v1";
const FC_ORDERS = "fc_orders_v1";

const FC_DEFAULT = {
  name: "French Crepes",
  tagline: "Real French crêpes, made in front of you.",
  intro:
    "Sweet or savoury, thin and crispy at the edges, generously filled. A little crêpe kiosk on West Green Road, Tottenham. Grab one on your way to Downhills Park.",
  phone: "07485 125572",
  phoneIntl: "447485125572",
  address1: "290 West Green Road",
  address2: "London N15 3QR",
  facebook: "https://www.facebook.com/p/French-Crepes-100069990287104/",
  instagram: "",
  rating: 4.8,
  reviewCount: 78,
  announcement: { on: true, text: "🎄 Christmas special: try our Nutella & chestnut crêpe this December!" },
  pricesConfirmed: false,
  closedToday: false,
  hours: {
    // 0 = Sunday
    0: { open: "09:00", close: "14:00", closed: false },
    1: { open: "07:00", close: "16:00", closed: false },
    2: { open: "07:00", close: "16:00", closed: false },
    3: { open: "07:00", close: "16:00", closed: false },
    4: { open: "07:00", close: "16:00", closed: false },
    5: { open: "07:00", close: "16:00", closed: false },
    6: { open: "08:00", close: "17:00", closed: false },
  },
  menu: [
    {
      id: "s1",
      cat: "savoury",
      name: "Ham & Cheese",
      desc: "The classic, simple and perfect",
      price: 6.5,
      fav: true,
      available: true,
    },
    {
      id: "s2",
      cat: "savoury",
      name: "Ham, Cheese, Egg & Mushroom",
      desc: "The full French breakfast in a crêpe",
      price: 7.5,
      fav: false,
      available: true,
    },
    {
      id: "s3",
      cat: "savoury",
      name: "Chicken & Egg",
      desc: "Fresh onion, tomato, lettuce & homemade chilli sauce",
      price: 7.5,
      fav: true,
      available: true,
    },
    {
      id: "s4",
      cat: "savoury",
      name: "Tuna, Egg, Mushroom & Cheese",
      desc: "Hearty and filling",
      price: 7.5,
      fav: false,
      available: true,
    },
    {
      id: "s5",
      cat: "savoury",
      name: "Pizza Crêpe",
      desc: "Pepperoni, cheese & tomato",
      price: 7.0,
      fav: false,
      available: true,
    },
    {
      id: "s6",
      cat: "savoury",
      name: "Cheese & Egg",
      desc: "With a free side salad",
      price: 6.0,
      fav: false,
      available: true,
    },
    {
      id: "w1",
      cat: "sweet",
      name: "Nutella",
      desc: "Warm, melty, the one everyone loves",
      price: 4.5,
      fav: true,
      available: true,
    },
    {
      id: "w2",
      cat: "sweet",
      name: "Nutella & Banana",
      desc: "The park-walk classic",
      price: 5.5,
      fav: false,
      available: true,
    },
    {
      id: "w3",
      cat: "sweet",
      name: "Nutella & Strawberry",
      desc: "Fresh strawberries and Nutella",
      price: 5.5,
      fav: false,
      available: true,
    },
    {
      id: "w4",
      cat: "sweet",
      name: "Honey",
      desc: "Simple and sweet, kids love it",
      price: 4.0,
      fav: false,
      available: true,
    },
    {
      id: "w5",
      cat: "sweet",
      name: "Sugar & Lemon",
      desc: "The traditional French way",
      price: 3.5,
      fav: false,
      available: true,
    },
    { id: "d1", cat: "drinks", name: "Espresso", desc: "", price: 2.0, fav: false, available: true },
    {
      id: "d2",
      cat: "drinks",
      name: "Cappuccino / Latte",
      desc: "“Best coffee in North London”, says a customer",
      price: 3.0,
      fav: false,
      available: true,
    },
    {
      id: "d3",
      cat: "drinks",
      name: "Iced Coffee",
      desc: "Perfect with a sweet crêpe",
      price: 3.5,
      fav: false,
      available: true,
    },
    { id: "d4", cat: "drinks", name: "Hot Chocolate", desc: "", price: 3.0, fav: false, available: true },
    {
      id: "d5",
      cat: "drinks",
      name: "Soft drinks",
      desc: "Coke and more",
      price: 1.5,
      fav: false,
      available: true,
    },
  ],
  photos: [], // data URLs uploaded from the admin
  reviews: [
    {
      who: "June B.",
      text: "Best crepes in North London (maybe all of London?)! Very friendly service, delicious, generous fillings and made expertly.",
    },
    {
      who: "Vedjana F.",
      text: "The best crepes I’ve ever tasted. The savoury crepes specifically are to die for. Made me feel like I was actually in France.",
    },
    {
      who: "Roley P.",
      text: "Brilliant little crepe stall… Fresh, made right in front of you, and a good price too. Will be coming back 😊",
    },
    {
      who: "林寬",
      text: "Thin and crispy on the outer edge, soft and chewy in the middle. Great texture, packed with a generous amount of filling.",
    },
    {
      who: "Lachlan C.",
      text: "Legendary :) Really good value for money as well. Delicious food and not trying to overcharge.",
    },
    {
      who: "Sangita",
      text: "It’s a gem! Savoury crepes with homemade chilli served with a kind smile made our day. Thank you!",
    },
    {
      who: "Edward S.",
      text: "What an absolute gem right on our doorstep. Fantastic crepes, all home made ingredients, great value and friendly service.",
    },
  ],
  adminPin: "1234",
};

function fcLoad() {
  try {
    const raw = localStorage.getItem(FC_KEY);
    if (!raw) return structuredClone(FC_DEFAULT);
    return Object.assign(structuredClone(FC_DEFAULT), JSON.parse(raw));
  } catch (e) {
    return structuredClone(FC_DEFAULT);
  }
}
function fcSave(d) {
  localStorage.setItem(FC_KEY, JSON.stringify(d));
}
function fcReset() {
  localStorage.removeItem(FC_KEY);
}

function fcOrders() {
  try {
    return JSON.parse(localStorage.getItem(FC_ORDERS)) || [];
  } catch (e) {
    return [];
  }
}
function fcSaveOrders(o) {
  localStorage.setItem(FC_ORDERS, JSON.stringify(o));
}

const fcMoney = (n) => "£" + Number(n).toFixed(2);
const fcDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function fcFmtTime(t) {
  const [h, m] = t.split(":").map(Number);
  const s = h === 0 ? "12" : h > 12 ? h - 12 : h;
  return s + (m ? ":" + String(m).padStart(2, "0") : "") + (h >= 12 ? "pm" : "am");
}
function fcLondonNow() {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date());
  const g = (t) => p.find((x) => x.type === t).value;
  return {
    day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")),
    mins: (+g("hour") % 24) * 60 + +g("minute"),
  };
}
const fcToMins = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
function fcStatus(d) {
  const { day, mins } = fcLondonNow();
  const today = d.hours[day];
  if (!d.closedToday && !today.closed && mins >= fcToMins(today.open) && mins < fcToMins(today.close))
    return { open: true, text: "Open now · until " + fcFmtTime(today.close), day };
  for (let i = 0; i < 8; i++) {
    const n = (day + i) % 7,
      h = d.hours[n];
    if (h.closed) continue;
    if (i === 0 && (d.closedToday || mins >= fcToMins(h.open))) continue;
    const when = i === 0 ? "today" : i === 1 ? "tomorrow" : fcDays[n];
    return { open: false, text: "Closed now · opens " + when + " at " + fcFmtTime(h.open), day };
  }
  return { open: false, text: "Closed", day };
}
