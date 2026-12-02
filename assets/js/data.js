/* Picasso Intelligence — store data.
   Titles and prices come from store.cubemars.com/products.json.
   Verify every price before launch — they move. */

window.SITE = {
  brand: "Picasso Intelligence",
  tagline: "",
  /* The strip at the top of every page, rendered by renderChrome, so this list
     is the whole site's banner. "No Tariffs" is the trade's shorthand for DDP
     and what a competitor selling the same parts runs; the tariff is real and
     we pay it, and the buyer pays nothing on delivery. It holds for US orders.
     International orders are quoted per country with duty itemised, which the
     FAQ and the shipping policy say - the banner has no room to. */
  announce: ["US-based team", "No Tariffs", "Engineering support before and after you buy"],
  /* No phone number on the site by choice — enquiries come in by email so
     they arrive with the model and quantity written down. */
  email: "info@picassointelligence.com",
  /* Formspree relays the contact form. The endpoint is public by design — it
     ships in the page source — and the destination inbox is set in Formspree,
     never here. Free tier is 50 submissions a month. */
  formEndpoint: "https://formspree.io/f/xoeqdwez",
  /* Cloudflare Worker that creates the Stripe Checkout Session. Prices are
     resolved there, never here, so a tampered cart cannot set its own total.
     Empty until the worker is deployed — the cart falls back to the email flow. */
  checkoutEndpoint: "https://checkout.picasso-intelligence.workers.dev/",
  /* PayPal, taken directly rather than through Stripe: Stripe process PayPal
     only for businesses in 29 European countries, and this one is in New York.
     Venmo rides on the same integration -- one parameter on the SDK -- so it
     appears for US buyers who have the app, at no extra work.

     This id is public: it names the merchant to PayPal and ships in the page.
     The secret is a Cloudflare secret, PAYPAL_CLIENT_SECRET, and is not in
     this repository. Empty here means no PayPal button renders at all. */
  paypalClientId: "",
  /* Our price is the CubeMars online price × 1.12. Change a price here and
     nowhere else: tools/build-static.py regenerates the product pages, the
     sitemap, worker/prices.json and worker/checkout.bundled.js from this file.
     The Cloudflare worker is what Stripe actually charges, and it only picks
     up a change when checkout.bundled.js is pasted into the dashboard. */

  /* Above this order value the cart stops offering online payment and sends
     the buyer to a quote instead, because an order this size deserves the
     volume price from the supplier and freight worked out by a person. The
     worker enforces it too; the button alone is only a suggestion. */
  selfServeMax: 5000,

  /* Published volume discounts, off the list price of the goods. Nothing here
     is applied by code: an order this size is quoted rather than paid online,
     so these are the numbers a person quotes from. They are printed anyway,
     because a buyer sizing up a fleet order should be able to see the break
     before deciding whether it is worth asking.
     The FAQ answer and the "Request Volume Quote" card further down repeat
     these in prose. Change all three together. */
  volumeTiers: [
    { from: 5000,  off: 3 },
    { from: 10000, off: 5 },
    { from: 25000, off: 8 }
  ],
  /* Freight zones, charged once per order. This array is the ONE source of
     truth: tools/build-static.py copies it verbatim into the worker, so what
     the cart shows and what Stripe charges cannot drift apart. Keys are quoted
     because the generator parses this block as JSON.

     rates    bands in ascending order; the first band whose `upTo` the
              subtotal has not reached wins. The last band must have
              "upTo": null so there is always a match.
     dutyPaid true where we pay the import duty (DDP). Only the US today —
              elsewhere duty varies far too much by destination.

     To open a country: add a zone with real freight numbers, e.g.
       { "code": "CA", "name": "Canada", "countries": ["CA"], "dutyPaid": false,
         "rates": [{ "upTo": 1500, "cost": 90 }, { "upTo": null, "cost": 0 }] }
     A second zone makes a "Ship to" selector appear in the cart by itself. */
  shippingZones: [
    { "code": "US", "name": "United States", "countries": ["US"], "dutyPaid": true,
      "rates": [{ "upTo": 100, "cost": 75 },
                { "upTo": 200, "cost": 55 },
                { "upTo": null, "cost": 0 }] }
  ],
  address: "215 W 125th St, New York, NY 10027",
  location: "New York",
  linkedin: "#",
  year: 2026,
  /* $ threshold above which ACH is promoted as the cheaper option */
  achThreshold: 1000
};

/* Nav is built from these. `parent: "actuators"` puts an entry in the
   Actuators dropdown; anything else becomes a top-level item. */
window.COLLECTIONS = [
  {
    id: "integrated", name: "Integrated Actuators", parent: "actuators", art: "actuator",
    children: ["ak", "ake", "aka", "akh"],
    tease: "Motor, gearbox, encoder, driver",
    blurb: "Complete joints with motor, planetary reducer, encoder, and driver in one housing.",
    long: "Everything needed to drive a joint, in one housing. AK covers the widest range of ratios and frame sizes, AKE trades a little range for lower backlash and higher torque density, AKA is built for high radial load, and AKH runs the cable straight through a hollow output shaft."
  },
  {
    id: "ak", name: "AK Series", parent: "actuators", group: "integrated", home: 1, art: "actuator",
    tease: "Planetary QDD, 1.3–48 N·m",
    blurb: "The general-purpose planetary joint, in the widest range of frame sizes and ratios.",
    long: "The line the rest are measured against: a brushless motor, a planetary reducer, an encoder and a driver in one housing, from a 53 mm 1.3 N·m joint up to a 98 mm 48 N·m one. Most models are sold with or without the driver board, so a design that already has its own electronics does not pay for a second set."
  },
  {
    id: "ake", name: "AKE Series", parent: "actuators", group: "integrated", art: "actuator",
    tease: "Low backlash, high torque density",
    blurb: "Quasi direct drive tuned for torque density and low backlash.",
    long: "AKE trades some of the AK line's range for a stiffer, denser joint: more torque for the same frame, and less lost motion at reversal. It suits exoskeletons and industrial automation, where the joint is inside a limb and the backlash shows up at the far end of it."
  },
  {
    id: "aka", name: "AKA Series", parent: "actuators", group: "integrated", art: "actuator",
    tease: "Built for high radial load",
    blurb: "For joints that carry the load sideways — wheeled robots and AGVs.",
    long: "A structural redesign around the bearing rather than the motor, so the output can take radial load directly instead of needing a bearing block around it. That is what a drive wheel does to a joint, which is why this is the series for wheeled robots and AGVs."
  },
  {
    id: "akh", name: "AKH Series", parent: "actuators", group: "integrated", art: "hollow",
    tease: "Hollow output shaft, 26–74 N·m",
    blurb: "Runs the cable straight through the output shaft.",
    long: "The output shaft is hollow, so power and signal pass through the joint rather than looping around the outside of it — which is what lets a multi-axis arm rotate without a service loop, and what stops a harness from being the part that fails first."
  },
  {
    id: "ak-variants", name: "AKE · AKH · AKA", parent: "actuators", group: "integrated",
    children: ["ake", "akh", "aka"], home: 2, listed: false, art: "actuator",
    tease: "Torque density, hollow shaft, radial load",
    blurb: "Three AK variants, each re-engineered for one demand the standard line does not meet.",
    long: "Where the AK line is the general answer, these three are specific ones. AKE trades some of AK's range for a stiffer joint with less lost motion at reversal. AKH runs the cable through a hollow output shaft, so an arm can keep rotating without a service loop. AKA rebuilds the output around the bearing so it can take radial load directly, which is what a drive wheel does to a joint."
  },
  {
    id: "frameless", name: "Frameless Motors", parent: "actuators", home: 3, art: "frameless",
    tease: "Rotor + stator sets",
    blurb: "Rotor and stator sets with no housing, for teams designing their own actuator.",
    long: "Frameless sets ship as a matched rotor and stator with no housing, bearings, or shaft, so the actuator geometry is entirely yours. RI inrunner sets suit long, slim joints; RO outrunner sets suit short, wide pancake designs."
  },
  /* Neither of the two parts here fits anywhere else: they have no gearbox,
     so they are not integrated actuators; they have a housing, bearings and a
     shaft, so they are not frameless sets; and they are not tuned for the
     near-zero-speed holding a gimbal motor is built for. Two products is a
     thin collection, but filing them under a heading that is wrong is worse.
     The comment lives outside the braces because tools/build-static.py finds
     a collection with `{\s*id:` and will not see one that opens with a
     comment - that is how this collection got no page the first time. */
  {
    id: "directdrive", name: "Direct Drive Motors", parent: "actuators", home: 5, art: "frameless",
    tease: "No gearbox, no backlash",
    blurb: "Housed motors that drive the load straight off the rotor, with no reduction in between.",
    long: "A gearbox multiplies torque and adds backlash, friction and one more thing to wear out. A direct drive has none of it: what the rotor makes is what the output gives, and the position you command is the position you get. The price is torque — these are measured in tenths of a newton-metre where a geared joint of the same diameter is measured in tens — so they suit light, fast, precise axes rather than anything that has to hold a load up."
  },
  {
    id: "underwater", name: "Underwater Thrusters", parent: "actuators", home: 6, art: "prop",
    tease: "Sealed thrusters and ESCs",
    blurb: "Sealed thrusters for ROVs, unmanned surface vessels and electric surfboards.",
    long: "Sealed units built to run submerged without maintenance: the working parts sit inside an aluminium casing filled with thermally conductive compound, so heat leaves through the water rather than through a fan. The choice between the two series is depth \u2014 SW is rated to 30 m and suits surface craft and boards, DW to 350 m and suits ROVs. Both need an external ESC, sold two to a set."
  },
  {
    id: "gimbal", name: "Gimbal Motors", parent: "actuators", home: 4, art: "gimbal",
    tease: "Low cogging, direct drive",
    blurb: "Low-cogging direct-drive motors for stabilisers, scanning heads, and sensor pods.",
    long: "High pole count and a large hollow centre, tuned so the motor holds position smoothly at near-zero speed. Standard picks for camera stabilisers, lidar and radar heads, and any pod that must stay pointed while the vehicle under it does not."
  },
  {
    id: "accessories", name: "Accessories", parent: "actuators", home: 7, art: "accessory",
    /* Left to itself the card picks the first accessory with a photo, which
       is a bare circuit board — it reads as a spare part, not a category.
       The R-LINK is the one accessory that looks like a product. */
    hero: "rubik-link-v3-0",
    tease: "Drivers, adapters, links",
    blurb: "Driver boards, CAN adapters, and configuration links for the actuators we carry.",
    long: "The small parts that hold up a build: standalone driver boards for each actuator series, USB-to-CAN links for configuration and tuning, and the cabling that connects them."
  }

];

/* The second way into the catalogue: what you are building, rather than
   which series it belongs to. A model can sit in more than one. */
/* The second way into the catalogue: what you are building, rather than
   which series it belongs to. A model can sit in more than one. */
window.APPLICATIONS = [
  {
    id: "humanoid", name: "Humanoid Robots", art: "actuator",
    blurb: "Joint modules from wrist to hip. Distal joints are chosen on weight, proximal joints on torque.",
    /* Joints are views over this set, not a partition — the same actuator can
       serve a shoulder on one machine and a hip on another, so these lists
       overlap by design. Every note states considerations, not endorsements. */
    /* Joint name alone does not set torque — robot mass and limb length do.
       CubeMars' own material recommends peaks from 22 to 222 N.m for the same
       joint across two documents, because neither states a machine scale. */
    jointScale: "Figures below assume a humanoid in roughly the 30–40 kg, 1.3 m class. Torque scales with robot mass and limb length, so treat these as a starting point and re-run the numbers for your machine.",
    joints: [
      {
        id: "shoulder", name: "Shoulder", group: "Upper limb",
        note: "Three degrees of freedom carrying the whole arm at the longest lever arm on the upper body. Torque demand is usually dominated by the arm's own mass at full extension rather than by the payload, so size on the extended-arm case. The pitch axis normally needs the most; roll and yaw can be smaller. Keeping reduction low enough to stay backdrivable means a collision pushes the arm instead of the structure.",
        products: [
          "ak70-9-v3-0-kv60-without-driver", "ak80-9-v3-0-kv100-without-driver", "ak60-39-v3-0",
          "ak10-9-v3-0-kv60", "ak10-9-v2-0-kv60", "akh70-16-v1-0-kv41"
        ]
      },
      {
        id: "elbow", name: "Elbow", group: "Upper limb",
        note: "One degree of freedom carrying forearm mass plus payload. Do not assume it can be a size down from the shoulder: on Unitree's H1-2 and G1 the elbow and shoulder are specified at the same torque as each other. Weight matters more here than the torque figure suggests, because the elbow actuator's own mass becomes a load the shoulder has to hold at full extension — every 100 g spent here is paid for again upstream.",
        products: [
          "ak45-36-kv80-with-driver", "ak45-36-v3-0-kv80", "ak70-9-v3-0-kv60-without-driver", "ak80-9-v3-0-kv100-without-driver"
        ]
      },
      {
        id: "wrist", name: "Wrist", group: "Upper limb",
        note: "Two or three degrees of freedom at the very end of the chain, where weight is the binding constraint rather than torque — mass here is multiplied by the entire arm's lever arm. Outer diameter matters as much as torque, because the roll axis usually has to package inside the forearm.",
        products: [
          "ak40-10-kv170-without-driver", "ak40-10-v3-0-kv170", "ak45-10-kv75-without-driver", "ak45-10-v3-0-kv75"
        ]
      },
      {
        id: "neck", name: "Neck", group: "Upper limb",
        note: "Two or three degrees of freedom carrying only the head and its sensors — the lightest joint in the machine. Torque is rarely the deciding factor; smooth low-speed motion is. Head motion is what people read as lifelike, and any cogging or velocity ripple also shows up directly in whatever the head-mounted cameras are recording.",
        products: [
          "ak40-10-kv170-without-driver", "ak40-10-v3-0-kv170", "ak45-10-kv75-without-driver", "ak45-10-v3-0-kv75"
        ]
      },
      {
        id: "hip", name: "Hip", group: "Lower limb",
        note: "Three degrees of freedom and the highest sustained torque in the machine, though not the highest peak — the knee normally exceeds it there. It carries the entire upper body, and in single-support stance one hip holds the whole mass on its own. Rated and peak are different questions here and both bind: rated covers standing and walking, peak covers stepping and recovery, and the multi-axis layout means the strongest axis sets the package size.",
        products: [
          "ak10-9-v3-0-kv60", "ak10-9-v2-0-kv60", "ak60-39-v3-0",
          "akh70-16-v1-0-kv41", "ak80-64-kv80", "akh70-48-v1-0-kv41"
        ]
      },
      {
        id: "knee", name: "Knee", group: "Lower limb",
        note: "Usually the strongest single axis in the machine — on both Unitree's H1-2 and G1 the knee peak exceeds the hip. Size it on peak rather than rated, because squatting, jumping and landing set the number, not steady walking; a common starting rule is a peak of two to four times the rated figure. Reduction has to stay low enough to remain backdrivable — a knee that cannot be driven backwards cannot absorb a landing or run a fall-protection routine.",
        products: [
          "ak10-9-v3-0-kv60", "ak10-9-v2-0-kv60", "ak60-39-v3-0",
          "akh70-16-v1-0-kv41", "ak80-64-kv80", "akh70-48-v1-0-kv41"
        ]
      },
      {
        id: "ankle", name: "Ankle", group: "Lower limb",
        note: "Two degrees of freedom and the hardest packaging problem in the leg. It needs real torque for push-off, but its own mass sits at the far end of the limb where it costs the knee and hip the most. This is why many designs move the actuators up the shank and drive the ankle through linkages or belts instead of mounting them at the joint.",
        products: [
          "ak70-9-v3-0-kv60-without-driver", "ak80-9-v3-0-kv100-without-driver", "akh70-16-v1-0-kv41",
          "ak10-9-v3-0-kv60", "ak60-39-v3-0"
        ]
      }
    ],
    products: [
      "ak40-10-kv170-without-driver", "ak40-10-v3-0-kv170", "ak45-10-kv75-without-driver",
      "ak45-10-v3-0-kv75", "ak45-36-kv80-with-driver", "ak45-36-v3-0-kv80",
      "ak70-9-v3-0-kv60-without-driver", "ak80-9-v3-0-kv100-without-driver", "ak60-39-v3-0",
      "ak10-9-v3-0-kv60", "ak10-9-v2-0-kv60", "ak80-64-kv80",
      "akh70-16-v1-0-kv41", "akh70-48-v1-0-kv41"
    ]
  },
  {
    id: "exoskeleton", name: "Exoskeletons", art: "actuator",
    blurb: "Backdrivable joints at low reduction, where the wearer has to be able to push the actuator around.",
    products: [
      "ak10-9-v3-0-kv60", "ak10-9-v2-0-kv60", "ak80-9-v3-0-kv100-without-driver",
      "ak80-8-kv60-without-driver", "ak80-64-kv80",
      "ake60-8-kv80", "ake80-8-kv30", "ake90-8-kv35"
    ]
  },
  {
    id: "quadruped", name: "Quadruped Robots", art: "actuator",
    blurb: "High peak torque with enough transparency to run a torque loop on the leg.",
    products: [
      "ak10-9-v3-0-kv60", "ak10-9-v2-0-kv60", "ak80-9-v3-0-kv100-without-driver",
      "ak80-8-kv60-without-driver", "ak80-64-kv80",
      "ak70-9-v3-0-kv60-without-driver", "ak70-9-v3-0-kv60-with-driver", "ak70-10-kv100-without-driver",
      "ak60-39-v3-0"
    ]
  },
  {
    id: "cobot-medical", name: "Cobot and Medical Arms", art: "hollow",
    blurb: "Low backlash and hollow output shafts, so power and CAN run inside the arm instead of around it.",
    products: [
      "akh70-16-v1-0-kv41", "akh70-48-v1-0-kv41", "ake60-8-kv80",
      "ake80-8-kv30", "ake90-8-kv35", "ak10-9-v3-0-kv60",
      "ri20-kv600", "ri30-kv260", "ri50-kv100-without-hall",
      "ri60-kv120-without-hall", "ri70-kv95-without-hall", "ri80-v2-0-kv75-without-hall",
      "ri100-kv105-without-hall", "ri75-ph-kv70", "ri85-ph-kv85",
      "ri115-ph-kv40"
    ]
  },
  {
    id: "agv", name: "Wheeled Robots and AGVs", art: "actuator",
    blurb: "Built for the radial load a driven wheel puts on the output bearing.",
    products: [
      "aka60-6-kv80", "aka10-9-kv60", "ak60-6-v3-0-kv80",
      "ak60-6-v1-1-kv140", "ak70-10-kv100-without-driver", "ak80-8-kv60-without-driver"
    ]
  },
  {
    id: "gimbal-system", name: "Gimbals and Sensor Pods", art: "gimbal",
    blurb: "Direct drive with low cogging, so the pod holds its aim at near-zero speed.",
    products: [
      "gl30-kv290-without-encoder", "gl35-kv100-without-encoder", "gl40-kv70-without-encoder",
      "gl40-kv82-5", "gl60-kv25-without-encoder", "gl60-kv28",
      "gl80-kv30", "gl80-kv60", "gl100-kv10",
      "ro40-kv140-lite", "ro50-kv108-lite", "ro60-kv115-lite",
      "ro80-kv105-lite", "ro100-kv55-lite"
    ]
  },
  /* Seventeen thrusters and a collection page for them, and until now no page
     answering the question people actually type - "thruster for an ROV",
     "actuator for a hydrokinetic turbine". Both customers in this space
     arrived by referral rather than by search.

     The blurb draws the line that matters and that nothing else on the site
     draws: the thrusters are sealed and the actuators are not. Someone
     planning to put an AKE80-8 in water needs to read that before they buy
     it, and it is the one sentence no competitor's category page bothers to
     write.

     This comment sits outside the object on purpose. parse_taxonomy matches
     `{` followed by `id:`, so a comment between the two makes the whole entry
     invisible to the build - six applications went in and six came out. */
  {
    id: "marine", name: "Marine and Underwater Robotics", art: "prop",
    blurb: "Sealed thrusters rated to 30 or 350 m, and the dry-side actuators that go inside the hull with them. Only the thrusters are sealed — the joint modules and gimbal motors are not, and belong in a flooded-and-compensated or dry pressure housing.",
    products: [
      "sw7-thruster", "sw12-thruster", "sw17-thruster",
      "dw10-thruster", "dw15-thruster", "dw20-thruster", "dw25-thruster",
      "w30-thruster", "tw-40a-12s", "tw-80a-12s",
      "ake60-8-kv80", "ake80-8-kv30", "ake90-8-kv35", "gl100-kv10"
    ]
  }
];

/* Some figures here were not in the source this file was built from, and were
   taken from CubeMars' newer product pages at cubemars.com/product/<slug>.html
   rather than the older goods-NNNN pages or the Shopify product JSON. Those
   newer pages each carry a comparison table covering a whole series, and that
   table is the source for:

     AKA60-6 / AKA10-9   reduction ratio 6:1 and 9:1, and one encoder each
                         (the table's Encoder column reads "Single")
     RI75-PH / RI85-PH / RI115-PH
                         rated torque, voltage, speed, no-load speed, current,
                         and phase-to-phase resistance and inductance

   The AKA ratios were first recovered arithmetically - Kv x rated voltage over
   the published no-load output speed gives exactly 6.00 and 9.00 - and the
   comparison table then confirmed both, so they are CubeMars' own figures and
   not an inference.

   Still missing and not published anywhere we can find: the rated voltage of
   GL60 KV28, and the encoder type and resolution for AKA and AKE, which the
   table marks only as present or blank. AKE's Encoder column is empty and its
   Driver Board column reads "No", so an AKE ships without the board an AKA
   has - worth saying on the page rather than leaving a buyer to find out. */
window.PRODUCTS = [
  { id: "rubik-link-v3-0-cables", name: "RUBIK LINK V3.0 Cable Set", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 6,
    blurb: "Replacement cable set. Supplied loose, not with a motor.",
    specs: { "Contents": "AKA debug ×2, AK debug ×2", "Fits": "RUBIK LINK V3.0" }, images: ["rubik-link-v3-0-cables-1.webp"] },
  /* MyActuator, not CubeMars. The brand is in the name on purpose: this site
     stopped rendering brand anywhere on 2026-08-25, and a second maker's part
     on an unlabelled card would read as a CubeMars one.
     No photograph yet, so images is empty and the card falls back to the
     generated art. The hollow bore diameter is the one spec MyActuator's
     public pages do not state - it is on the installation drawing, and it
     belongs here once someone has read it off. */
  { id: "rmd-h-70-15-200-c", name: "MyActuator RMD-H-70-15-200-C", brand: "MyActuator", series: "H Series", collection: "directdrive", art: "hollow", size: 0.98, price: 295,
    fit: "800 mN·m rated and 2 N·m peak from a Ф70 x 49.5 mm, 470 g frame, direct drive on 48 V. 2400 RPM rated and 2800 RPM no-load.",
    blurb: "A 70 mm direct drive with the bore running straight through it, so the harness passes through the joint rather than around it. Torque comes off the rotor with no gearbox in between: nothing to take up as backlash, and nothing in the drivetrain to wear. The driver, the CAN bus and a 17-bit absolute encoder all sit inside the housing, so this commissions as one part — unlike the bare R-series motors alongside it, which need a driver chosen and tuned before they turn.",
    specs: { "Reduction Ratio": "1:1", "Rated Torque (N·m)": "0.8", "Peak Torque (N·m)": "2", "Rated Voltage (V)": "48", "Rated Power (W)": "200", "Rated Speed (RPM)": "2400", "No-Load Speed (RPM)": "2800", "OD (mm)": "70", "Height (mm)": "49.5", "Weight (g)": "470", "Rated Current (A)": "4.4", "Peak Current (A)": "13.2", "No-Load Current (A)": "0.18", "Kt (N·m/A)": "0.18", "Ke (V/kRPM)": "17", "Pole Pairs": "13", "Inertia (g·cm²)": "1800", "Cogging Torque (mN·m)": "31", "Winding Resistance (Ω)": "0.5", "Winding Inductance (mH)": "0.55", "Winding Type": "Y", "Max Axial Load (kN)": "1.87", "Max Radial Load (kN)": "0.44", "Efficiency": ">84%", "Repeat Positioning Accuracy": "<0.01°", "Encoder Type": "ABS 17-bit", "Rotor Type": "Outer rotor", "Communication": "CAN BUS", "Insulation Class": "F" }, images: ["rmd-h-70-15-200-c-1.webp"] },
  { id: "r100-kv90", name: "R100 KV90", brand: "CubeMars", series: "R Series", collection: "directdrive", art: "hollow", size: 1.14, price: 478,
    fit: "3.7 N·m rated and 11 N·m peak from a Ф106.8 mm, 731 g housed frame, direct drive on 48 V. Kv 90, 35 A continuous and 104 A peak, with Hall sensors built in. CubeMars lists it for heavy-load legged robots.",
    blurb: "The largest of the R series, and the only CubeMars direct drive here that arrives as a finished motor: the Hall sensors, the bearings and the bore are already in it, where the frameless RI and RO rotors leave all three to you. There is no gearbox, so there is no backlash to take up and nothing in the drivetrain to wear. Mounting holes are left in the bell for a harmonic drive or a flange when the joint needs more torque than 11 N·m.",
    specs: { "Reduction Ratio": "1:1", "Rated Torque (N·m)": "3.7", "Peak Torque (N·m)": "11", "OD (mm)": "106.8", "Weight (g)": "731", "Rated Voltage (V)": "48", "Continuous Torque Max Speed (RPM)": "3800", "Rated Current (A)": "35", "Peak Current (A)": "104", "Kv (RPM/V)": "90", "Kt (N·m/A)": "0.106", "Hall Sensor": "Yes", "Hall Electrical Angle": "120±20°", "Rotor Type": "Outer rotor", "Driving Way": "FOC", "Application": "Legged Robot" }, images: ["r100-kv90-1.webp", "r100-kv90-2.webp"] },
  { id: "r60-kv115", name: "R60 KV115", brand: "CubeMars", series: "R Series", collection: "directdrive", art: "hollow", size: 0.98, price: 200,
    fit: "0.75 N·m rated and 2.3 N·m peak from a Ф69 mm, 248 g housed frame, direct drive on 48 V. Kv 115, 9 A continuous and 28 A peak, with Hall sensors built in. CubeMars lists it for AGVs and mobile robots.",
    blurb: "The small end of the R series, and a finished motor rather than a kit: the Hall sensors, the bearings and the bore are already in it, where the frameless RI and RO rotors leave all three to you. No gearbox, so no backlash and nothing in the drivetrain to wear. The bell carries mounting holes for a harmonic drive or a flange when a joint needs more than 2.3 N·m, and the three-phase leads and the Hall cable are both connectorised.",
    specs: { "Reduction Ratio": "1:1", "Rated Torque (N·m)": "0.75", "Peak Torque (N·m)": "2.3", "OD (mm)": "69", "Weight (g)": "248", "Rated Voltage (V)": "48", "Continuous Torque Max Speed (RPM)": "4150", "Rated Current (A)": "9", "Peak Current (A)": "28", "Kv (RPM/V)": "115", "Kt (N·m/A)": "0.083", "Hall Sensor": "Yes", "Rotor Type": "Outer rotor", "Driving Way": "FOC", "Application": "AGV, AMR" }, images: ["r60-kv115-1.webp", "r60-kv115-2.webp", "r60-kv115-3.webp"] },
  { id: "sw7-thruster", name: "SW7 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 269, variantGroupName: "SW7 Thruster", variantGroup: "sw7-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "The smallest SW thruster: ≥7 kgf of bollard thrust on 360 W at 36 V. A Ø80 mm propeller, 700 g in air, 395 g in water and a working depth of 0–30 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥7", "Rated Power (W)": "360", "Rated Voltage (V)": "36", "Applicable Water Depth": "0–30 m", "Propeller Diameter": "Ø80 mm", "Weight in Air (g)": "700", "Weight in Water (g)": "395", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (matte) Ø6.5 mm, 3×18 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["sw7-thruster-1.webp", "sw7-thruster-2.webp", "sw7-thruster-3.webp", "sw7-thruster-4.webp"],
    video: { v: "sw7-thruster.mp4", p: "sw7-thruster.webp" } },
  { id: "sw7-thruster-ccw", name: "SW7 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 269, variantGroupName: "SW7 Thruster", variantGroup: "sw7-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "The smallest SW thruster: ≥7 kgf of bollard thrust on 360 W at 36 V. A Ø80 mm propeller, 700 g in air, 395 g in water and a working depth of 0–30 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥7", "Rated Power (W)": "360", "Rated Voltage (V)": "36", "Applicable Water Depth": "0–30 m", "Propeller Diameter": "Ø80 mm", "Weight in Air (g)": "700", "Weight in Water (g)": "395", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (matte) Ø6.5 mm, 3×18 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["sw7-thruster-1.webp", "sw7-thruster-2.webp", "sw7-thruster-3.webp", "sw7-thruster-4.webp"],
    video: { v: "sw7-thruster.mp4", p: "sw7-thruster.webp" } },
  { id: "sw12-thruster", name: "SW12 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 381, variantGroupName: "SW12 Thruster", variantGroup: "sw12-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "≥12 kgf of bollard thrust on 520 W at 48 V. A Ø106 mm propeller, 1180 g in air, 640 g in water and a working depth of 0–30 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥12", "Rated Power (W)": "520", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–30 m", "Propeller Diameter": "Ø106 mm", "Weight in Air (g)": "1180", "Weight in Water (g)": "640", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8 mm, 3×16 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["sw12-thruster-1.webp", "sw12-thruster-2.webp", "sw12-thruster-3.webp", "sw12-thruster-4.webp"],
    video: { v: "sw12-thruster.mp4", p: "sw12-thruster.webp" } },
  { id: "sw12-thruster-ccw", name: "SW12 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 381, variantGroupName: "SW12 Thruster", variantGroup: "sw12-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "≥12 kgf of bollard thrust on 520 W at 48 V. A Ø106 mm propeller, 1180 g in air, 640 g in water and a working depth of 0–30 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥12", "Rated Power (W)": "520", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–30 m", "Propeller Diameter": "Ø106 mm", "Weight in Air (g)": "1180", "Weight in Water (g)": "640", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8 mm, 3×16 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["sw12-thruster-1.webp", "sw12-thruster-2.webp", "sw12-thruster-3.webp", "sw12-thruster-4.webp"],
    video: { v: "sw12-thruster.mp4", p: "sw12-thruster.webp" } },
  { id: "sw17-thruster", name: "SW17 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 526, variantGroupName: "SW17 Thruster", variantGroup: "sw17-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "The largest SW thruster: ≥17 kgf of bollard thrust on 870 W at 48 V. A Ø106 mm propeller, 1350 g in air, 775 g in water and a working depth of 0–30 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥17", "Rated Power (W)": "870", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–30 m", "Propeller Diameter": "Ø106 mm", "Weight in Air (g)": "1350", "Weight in Water (g)": "775", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8.5 mm, 3×14 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["sw17-thruster-1.webp", "sw17-thruster-2.webp", "sw17-thruster-3.webp", "sw17-thruster-4.webp"],
    video: { v: "sw17-thruster.mp4", p: "sw17-thruster.webp" } },
  { id: "sw17-thruster-ccw", name: "SW17 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 526, variantGroupName: "SW17 Thruster", variantGroup: "sw17-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "The largest SW thruster: ≥17 kgf of bollard thrust on 870 W at 48 V. A Ø106 mm propeller, 1350 g in air, 775 g in water and a working depth of 0–30 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥17", "Rated Power (W)": "870", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–30 m", "Propeller Diameter": "Ø106 mm", "Weight in Air (g)": "1350", "Weight in Water (g)": "775", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8.5 mm, 3×14 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["sw17-thruster-1.webp", "sw17-thruster-2.webp", "sw17-thruster-3.webp", "sw17-thruster-4.webp"],
    video: { v: "sw17-thruster.mp4", p: "sw17-thruster.webp" } },
  { id: "dw10-thruster", name: "DW10 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 336, variantGroupName: "DW10 Thruster", variantGroup: "dw10-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "The smallest DW thruster: ≥10 kgf of bollard thrust on 540 W at 36 V. A Ø80 mm propeller, 845 g in air, 480 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥10", "Rated Power (W)": "540", "Rated Voltage (V)": "36", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø80 mm", "Weight in Air (g)": "845", "Weight in Water (g)": "480", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8 mm, 3×16 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw10-thruster-1.webp", "dw10-thruster-2.webp", "dw10-thruster-3.webp", "dw10-thruster-4.webp"],
    video: { v: "dw10-thruster.mp4", p: "dw10-thruster.webp" } },
  { id: "dw10-thruster-ccw", name: "DW10 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 336, variantGroupName: "DW10 Thruster", variantGroup: "dw10-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "The smallest DW thruster: ≥10 kgf of bollard thrust on 540 W at 36 V. A Ø80 mm propeller, 845 g in air, 480 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥10", "Rated Power (W)": "540", "Rated Voltage (V)": "36", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø80 mm", "Weight in Air (g)": "845", "Weight in Water (g)": "480", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8 mm, 3×16 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw10-thruster-1.webp", "dw10-thruster-2.webp", "dw10-thruster-3.webp", "dw10-thruster-4.webp"],
    video: { v: "dw10-thruster.mp4", p: "dw10-thruster.webp" } },
  { id: "dw15-thruster", name: "DW15 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 448, variantGroupName: "DW15 Thruster", variantGroup: "dw15-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "≥15 kgf of bollard thrust on 750 W at 48 V. A Ø106 mm propeller, 1260 g in air, 735 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥15", "Rated Power (W)": "750", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø106 mm", "Weight in Air (g)": "1260", "Weight in Water (g)": "735", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8 mm, 3×16 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw15-thruster-1.webp", "dw15-thruster-2.webp", "dw15-thruster-3.webp", "dw15-thruster-4.webp"],
    video: { v: "dw15-thruster.mp4", p: "dw15-thruster.webp" } },
  { id: "dw15-thruster-ccw", name: "DW15 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 448, variantGroupName: "DW15 Thruster", variantGroup: "dw15-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "≥15 kgf of bollard thrust on 750 W at 48 V. A Ø106 mm propeller, 1260 g in air, 735 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥15", "Rated Power (W)": "750", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø106 mm", "Weight in Air (g)": "1260", "Weight in Water (g)": "735", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (glossy) Ø8 mm, 3×16 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw15-thruster-1.webp", "dw15-thruster-2.webp", "dw15-thruster-3.webp", "dw15-thruster-4.webp"],
    video: { v: "dw15-thruster.mp4", p: "dw15-thruster.webp" } },
  { id: "dw20-thruster", name: "DW20 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 593, variantGroupName: "DW20 Thruster", variantGroup: "dw20-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "≥20 kgf of bollard thrust on 910 W at 48 V. A Ø126 mm propeller, 1630 g in air, 950 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥20", "Rated Power (W)": "910", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø126 mm", "Weight in Air (g)": "1630", "Weight in Water (g)": "950", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (matte) Ø9 mm, 3×13 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw20-thruster-1.webp", "dw20-thruster-2.webp", "dw20-thruster-3.webp", "dw20-thruster-4.webp"],
    video: { v: "dw20-thruster.mp4", p: "dw20-thruster.webp" } },
  { id: "dw20-thruster-ccw", name: "DW20 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 593, variantGroupName: "DW20 Thruster", variantGroup: "dw20-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "≥20 kgf of bollard thrust on 910 W at 48 V. A Ø126 mm propeller, 1630 g in air, 950 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥20", "Rated Power (W)": "910", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø126 mm", "Weight in Air (g)": "1630", "Weight in Water (g)": "950", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (matte) Ø9 mm, 3×13 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw20-thruster-1.webp", "dw20-thruster-2.webp", "dw20-thruster-3.webp", "dw20-thruster-4.webp"],
    video: { v: "dw20-thruster.mp4", p: "dw20-thruster.webp" } },
  { id: "dw25-thruster", name: "DW25 Thruster CW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 672, variantGroupName: "DW25 Thruster", variantGroup: "dw25-thruster", variantAxis: "Rotation", variantLabel: "CW", fit: "The largest DW thruster: ≥25 kgf of bollard thrust on 1315 W at 48 V. A Ø126 mm propeller, 1790 g in air, 995 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥25", "Rated Power (W)": "1315", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø126 mm", "Weight in Air (g)": "1790", "Weight in Water (g)": "995", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (matte) Ø9.5 mm, 3×12 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw25-thruster-1.webp", "dw25-thruster-2.webp", "dw25-thruster-3.webp", "dw25-thruster-4.webp"],
    video: { v: "dw25-thruster.mp4", p: "dw25-thruster.webp" } },
  { id: "dw25-thruster-ccw", name: "DW25 Thruster CCW", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 672, variantGroupName: "DW25 Thruster", variantGroup: "dw25-thruster", variantAxis: "Rotation", variantLabel: "CCW", fit: "The largest DW thruster: ≥25 kgf of bollard thrust on 1315 W at 48 V. A Ø126 mm propeller, 1790 g in air, 995 g in water and a working depth of 0–350 m. Driven by an external ESC (TW-40A-12S or TW-80A-12S), which is a separate part.",
    blurb: "Sealed underwater thruster. The working parts sit inside a sealed aluminium casing filled with thermally conductive compound, so it sheds heat into the water it is running in and keeps sand and grit out. Two-stage sealing chamber on the main shaft.",
    specs: { "Maximum Bollard Thrust (kgf)": "≥25", "Rated Power (W)": "1315", "Rated Voltage (V)": "48", "Applicable Water Depth": "0–350 m", "Propeller Diameter": "Ø126 mm", "Weight in Air (g)": "1790", "Weight in Water (g)": "995", "Nozzle Material": "POM", "Shell Material": "Aluminium alloy", "Propeller Material": "Aluminium alloy", "Main Shaft Sealing": "Low-resistance dynamic seal", "Main Body Structure": "Two-stage sealing chamber", "Cable": "TPU (matte) Ø9.5 mm, 3×12 AWG, 1.5 m", "Driver": "External ESC (TW-40A-12S or TW-80A-12S)", "Operating Temperature": "0–40 °C (storage 0–50 °C)" }, images: ["dw25-thruster-1.webp", "dw25-thruster-2.webp", "dw25-thruster-3.webp", "dw25-thruster-4.webp"],
    video: { v: "dw25-thruster.mp4", p: "dw25-thruster.webp" } },
  { id: "w30-thruster", name: "W30 Thruster", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "prop", size: 0.95, price: 236,
    blurb: "Compact 30 mm-class thruster set: motor, purple PC propeller, nozzle and ESC. Rated to 200 m.",
    specs: { "Forward Thrust (kgf)": "6.7–7.7", "Backward Thrust (kgf)": "5.0–5.8", "Rated Power (W)": "480", "Rated Current (A)": "22", "Applicable Water Depth": "200 m", "Dimensions": "Ø100 × 108 mm", "Weight in Air (g)": "420", "Weight in Water (g)": "200", "Package Weight (g)": "710", "Motor": "W30 KV320", "Battery": "6S LiPo recommended", "ESC": "W30 ESC-8S-45A", "Propeller": "W30 purple PC", "Cable": "18 AWG × 1000 mm" }, images: ["w30-thruster-1.webp", "w30-thruster-2.webp", "w30-thruster-3.webp", "w30-thruster-4.webp", "w30-thruster-5.webp", "w30-thruster-6.webp", "w30-thruster-7.webp", "w30-thruster-8.webp", "w30-thruster-9.webp"],
    tech: [{ f: "w30-thruster-drawing.webp", t: "Dimensioned drawing" }],
    video: { v: "w30-thruster.mp4", p: "w30-thruster.webp" } },
  { id: "tw-40a-12s", name: "TW-40A-12S ESC (2 per set)", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "accessory", size: 0.8, price: 202, fit: "Fits the SW7, SW12, DW10 and DW15. Serial communication. Takes 6–12S input.",
    blurb: "Bi-directional ESC for the SW and DW thrusters, supplied two to a set. Throttle midpoint at 1500 µs: below is forward, above is reverse.",
    specs: { "Fits": "SW7, SW12, DW10, DW15", "Input Voltage": "6–12S", "Throttle Range": "1000–2000 µs", "Rotation": "1000–1500 µs forward / 1500–2000 µs reverse", "Communication": "Serial", "Size": "78 × 30 × 19.9 mm", "Weight, one unit (g)": "90.33", "Package": "140 × 137 × 77 mm, two ESCs" }, images: ["tw-40a-12s-1.webp", "tw-40a-12s-2.webp", "tw-40a-12s-3.webp", "tw-40a-12s-4.webp", "tw-40a-12s-5.webp"] },
  { id: "tw-80a-12s", name: "TW-80A-12S ESC (2 per set)", brand: "CubeMars", series: "Underwater", collection: "underwater", art: "accessory", size: 0.8, price: 246, fit: "Fits the SW17, DW20 and DW25. Serial communication. Takes 6–12S input.",
    blurb: "Bi-directional ESC for the SW and DW thrusters, supplied two to a set. Throttle midpoint at 1500 µs: below is forward, above is reverse.",
    specs: { "Fits": "SW17, DW20, DW25", "Input Voltage": "6–12S", "Throttle Range": "1000–2000 µs", "Rotation": "1000–1500 µs forward / 1500–2000 µs reverse", "Communication": "Serial", "Size": "83 × 35 × 22.8 mm", "Weight, one unit (g)": "149.33", "Package": "140 × 137 × 77 mm, two ESCs" }, images: ["tw-80a-12s-1.webp", "tw-80a-12s-2.webp", "tw-80a-12s-3.webp", "tw-80a-12s-4.webp"] },
  { id: "ak40-10-kv170-without-driver", name: "AK40-10 KV170", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.84, price: 112, fittedAlternative: "ak40-10-v3-0-kv170", driverBoard: "driver-board-for-ak-series", variantLabel: "Without driver",
    fit: "1.3 N·m rated and 4.1 N·m peak from a Ф53 x 37 mm, 200 g frame, geared 10:1, on 24 V. Kv 170, 370 RPM rated and 435 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The smallest joint in the AK line: brushless motor, planetary reducer, encoder and driver in one housing. Sized for the places an actuator has to disappear into the limb — humanoid wrists, grippers, small pan-tilt heads. Supplied without the driver board.",
    specs: { "Reduction Ratio": "10:1", "Rated Torque (N·m)": "1.3", "OD (mm)": "53", "Weight (g)": "200", "Peak Torque (N·m)": "4.1", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "370", "No-Load Speed (RPM)": "435", "Rated Current (A)": "2.7", "Peak Current (A)": "7.3", "Maximum Torque Density (N·m/kg)": "20.5", "Height (mm)": "37", "Backlash (arcmin)": "18", "Kv (RPM/V)": "170", "Kt (N·m/A)": "0.056", "Ke (V/kRPM)": "5.88", "Phase to Phase Resistance (mΩ)": "978", "Phase to Phase Inductance (μH)": "465", "Rotor Inertia (g·cm²)": "540", "Motor Constant (N·m/√W)": "0.0568", "Mechanical Time Constant (ms)": "2.2", "Pole Pairs": "14", "Number of Slots": "24", "Winding Type": "Delta", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-3P", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "50", "Basic Dynamic Load Rating Cr (N)": "2810", "Basic Static Load Rating C0r (N)": "2760", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak40-10-kv170-1.webp", "ak40-10-kv170-2.webp", "ak40-10-kv170-3.webp", "ak40-10-kv170-4.webp", "ak40-10-kv170-5.webp"],
    tech: [{ f: "ak40-10-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak40-10-3d-model-step.zip", t: "3D model, STEP", s: "551 KB" },
      { f: "ak40-10-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "43 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ] },
  { id: "ak45-10-kv75-without-driver", name: "AK45-10 KV75", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.87, price: 134, fittedAlternative: "ak45-10-v3-0-kv75", driverBoard: "driver-board-for-ak-series-ak45-10", variantLabel: "Without driver",
    fit: "2.5 N·m rated and 7 N·m peak from a Ф53 x 43 mm, 260 g frame, geared 10:1, on 24 V. Kv 75, 150 RPM rated and 180 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "A wider, slower AK40-10: the same 53 mm frame and 10:1 reduction, wound for roughly twice the torque at half the speed. The usual pick when a wrist or elbow needs holding torque more than it needs travel. Supplied without the driver board.",
    specs: { "Reduction Ratio": "10:1", "Rated Torque (N·m)": "2.5", "OD (mm)": "53", "Weight (g)": "260", "Peak Torque (N·m)": "7", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "150", "No-Load Speed (RPM)": "180", "Rated Current (A)": "2.1", "Peak Current (A)": "5", "Maximum Torque Density (N·m/kg)": "26.9", "Height (mm)": "43", "Backlash (arcmin)": "18", "Kv (RPM/V)": "75", "Kt (N·m/A)": "0.127", "Ke (V/kRPM)": "13.33", "Phase to Phase Resistance (mΩ)": "2200", "Phase to Phase Inductance (μH)": "1330", "Rotor Inertia (g·cm²)": "89", "Motor Constant (N·m/√W)": "0.0858", "Mechanical Time Constant (ms)": "0.6", "Pole Pairs": "14", "Number of Slots": "24", "Winding Type": "Delta", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-3P", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "60", "Basic Dynamic Load Rating Cr (N)": "2810", "Basic Static Load Rating C0r (N)": "2760", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak45-10-kv75-1.webp", "ak45-10-kv75-2.webp", "ak45-10-kv75-3.webp", "ak45-10-kv75-4.webp", "ak45-10-kv75-5.webp"],
    tech: [{ f: "ak45-10-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak45-10-3d-model-step.zip", t: "3D model, STEP", s: "16.9 MB" },
      { f: "ak45-10-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "80 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ] },
  { id: "ak40-10-v3-0-kv170", name: "AK40-10 V3.0 KV170", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.84, price: 152, driverBoard: "driver-board-for-ak-series-ak40-10-v30", fit: "1.3 N·m rated and 4.1 N·m peak from a Ф53 x 40.2 mm, 190 g frame, geared 10:1, on 24 V. Kv 170, 370 RPM rated and 435 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The V3.0 revision of the AK40-10, on the current driver board: one connector carrying power and CAN instead of two, and the V3.0 tool for calibration and CAN ID. Dual encoders, on the rotor and the output, so the joint reports where the load actually is rather than where the motor thinks it put it.",
    specs: { "Reduction Ratio": "10:1", "Rated Torque (N·m)": "1.3", "OD (mm)": "53", "Weight (g)": "190", "Peak Torque (N·m)": "4.1", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "370", "No-Load Speed (RPM)": "435", "Rated Current (A)": "2.7", "Peak Current (A)": "7.3", "Maximum Torque Density (N·m/kg)": "20.5", "Height (mm)": "40.2", "Backlash (arcmin)": "18", "Back Drive (N·m)": "0.06", "Kv (RPM/V)": "170", "Kt (N·m/A)": "0.056", "Ke (V/kRPM)": "5.88", "Phase to Phase Resistance (mΩ)": "978", "Phase to Phase Inductance (μH)": "465", "Rotor Inertia (g·cm²)": "97.35", "Motor Constant (N·m/√W)": "0.0568", "Pole Pairs": "14", "Number of Slots": "24", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder MT6835", "Inner Ring Encoder Resolution": "16bit", "Outer Ring Encoder Type": "Magnetic Encoder MT6835", "Outer Ring Encoder Resolution": "16bit", "Communication Method": "CAN", "CAN Connector": "XT30PW (2+2) -M", "UART Connector": "A1257WR-S-3P", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "50", "Basic Dynamic Load Rating Cr (N)": "2810", "Basic Static Load Rating C0r (N)": "2760", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak40-10-v3-0-kv170-1.webp", "ak40-10-v3-0-kv170-2.webp", "ak40-10-v3-0-kv170-3.webp", "ak40-10-v3-0-kv170-4.webp", "ak40-10-v3-0-kv170-5.webp"],
    downloads: [
      { f: "ak40-10-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "270 KB" },
      { f: "ak40-10-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "151 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    tech: [{ f: "ak40-10-v3-0-kv170-drawing.webp", t: "Dimensioned drawing" }, { f: "ak40-10-v3-0-kv170-wiring.webp", t: "Wiring and pin-out" }],
    video: { v: "ak40-10-v3-0-kv170.mp4", p: "ak40-10-v3-0-kv170.webp" } },
  { id: "ak45-10-v3-0-kv75", name: "AK45-10 V3.0 KV75", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.87, price: 175, driverBoard: "driver-board-for-ak-series-ak45-10-v30", fit: "2.5 N·m rated and 7 N·m peak from a Ф53 x 45.2 mm, 262 g frame, geared 10:1, on 24 V. Kv 75, 120 RPM rated and 180 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The V3.0 revision of the AK45-10, on the current driver board: one connector carrying power and CAN instead of two, and the V3.0 tool for calibration and CAN ID. Dual encoders, on the rotor and the output, so the joint reports where the load actually is rather than where the motor thinks it put it.",
    specs: { "Reduction Ratio": "10:1", "Rated Torque (N·m)": "2.5", "OD (mm)": "53", "Weight (g)": "262", "Peak Torque (N·m)": "7", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "120", "No-Load Speed (RPM)": "180", "Rated Current (A)": "1.9", "Peak Current (A)": "5", "Maximum Torque Density (N·m/kg)": "26.9", "Height (mm)": "45.2", "Backlash (arcmin)": "18", "Back Drive (N·m)": "0.1", "Kv (RPM/V)": "75", "Kt (N·m/A)": "0.127", "Ke (V/kRPM)": "13.33", "Phase to Phase Resistance (mΩ)": "2200", "Phase to Phase Inductance (μH)": "1330", "Rotor Inertia (g·cm²)": "157.33", "Motor Constant (N·m/√W)": "0.0858", "Pole Pairs": "14", "Number of Slots": "24", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder MT6835", "Inner Ring Encoder Resolution": "16bit", "Outer Ring Encoder Type": "Magnetic Encoder MT6835", "Outer Ring Encoder Resolution": "16bit", "Communication Method": "CAN", "CAN Connector": "XT30PW (2+2) -M", "UART Connector": "A1257WR-S-3P", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "50", "Basic Dynamic Load Rating Cr (N)": "2810", "Basic Static Load Rating C0r (N)": "2760", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak45-10-v3-0-kv75-1.webp", "ak45-10-v3-0-kv75-2.webp", "ak45-10-v3-0-kv75-3.webp", "ak45-10-v3-0-kv75-4.webp", "ak45-10-v3-0-kv75-5.webp"],
    downloads: [
      { f: "ak45-10-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "318 KB" },
      { f: "ak45-10-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "139 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    tech: [{ f: "ak45-10-v3-0-kv75-drawing.webp", t: "Dimensioned drawing" }, { f: "ak45-10-v3-0-kv75-wiring.webp", t: "Wiring and pin-out" }],
    video: { v: "ak45-10-v3-0-kv75.mp4", p: "ak45-10-v3-0-kv75.webp" } },
  { id: "ak45-36-v3-0-kv80", name: "AK45-36 V3.0 KV80", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.87, price: 208, driverBoard: "driver-board-for-ak-series-ak45-36-v30",
    fit: "8 N·m rated and 24 N·m peak from a Ф55 x 56.5 mm, 349 g frame, geared 36:1, on 24 V. Kv 80, 40 RPM rated and 52 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The V3.0 revision of the AK45-36: the same 36:1 gearing and torque density, on the current driver board and the V3.0 configuration tool. Dual encoders, on the rotor and the output, so the joint reports where the load actually is rather than where the motor thinks it put it.",
    specs: { "Reduction Ratio": "36:1", "Rated Torque (N·m)": "8", "OD (mm)": "55", "Weight (g)": "349", "Peak Torque (N·m)": "24", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "40", "No-Load Speed (RPM)": "52", "Rated Current (A)": "2", "Peak Current (A)": "6.5", "Maximum Torque Density (N·m/kg)": "70.5", "Height (mm)": "56.5", "Backlash (arcmin)": "12", "Back Drive (N·m)": "0.8", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.11", "Ke (V/kRPM)": "12.5", "Phase to Phase Resistance (mΩ)": "1800", "Phase to Phase Inductance (μH)": "1100", "Rotor Inertia (g·cm²)": "181.9", "Motor Constant (N·m/√W)": "0.15", "Pole Pairs": "14", "Number of Slots": "24", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder MT6835", "Inner Ring Encoder Resolution": "16bit", "Outer Ring Encoder Type": "Magnetic Encoder MT6835", "Outer Ring Encoder Resolution": "16bit", "Communication Method": "CAN", "CAN Connector": "XT30PW (2+2) -M", "UART Connector": "A1257WR-S-3P", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "50", "Basic Dynamic Load Rating Cr (N)": "2810", "Basic Static Load Rating C0r (N)": "2760", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak45-36-v3-0-kv80-1.webp", "ak45-36-v3-0-kv80-2.webp", "ak45-36-v3-0-kv80-3.webp", "ak45-36-v3-0-kv80-4.webp", "ak45-36-v3-0-kv80-5.webp"],
    downloads: [
      { f: "ak45-36-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "309 KB" },
      { f: "ak45-36-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "155 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    tech: [{ f: "ak45-36-v3-0-kv80-drawing.webp", t: "Dimensioned drawing" }, { f: "ak45-36-v3-0-kv80-wiring.webp", t: "Wiring and pin-out" }],
    video: { v: "ak45-36-v3-0-kv80.mp4", p: "ak45-36-v3-0-kv80.webp" } },
  { id: "ak45-36-kv80-without-driver", name: "AK45-36 KV80", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.87, price: 168, fittedAlternative: "ak45-36-v3-0-kv80", driverBoard: "driver-board-for-ak-series-ak45-36", variantLabel: "Without driver",
    fit: "8 N·m rated and 24 N·m peak from a Ф55 x 54 mm, 340 g frame, geared 36:1, on 24 V. Kv 80, 40 RPM rated and 52 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "A 36:1 reduction in the 55 mm frame, which is what turns a small actuator into a load-holding one — the torque of a joint half again its diameter, at a speed to match. That trade suits a joint that spends most of its time holding a position rather than moving through one: an ankle, a wrist, a gripper that has to stay clamped. Supplied without the driver board.",
    specs: { "Reduction Ratio": "36:1", "Rated Torque (N·m)": "8", "OD (mm)": "55", "Weight (g)": "340", "Peak Torque (N·m)": "24", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "40", "No-Load Speed (RPM)": "52", "Rated Current (A)": "2", "Peak Current (A)": "6.5", "Maximum Torque Density (N·m/kg)": "70.5", "Height (mm)": "54", "Backlash (arcmin)": "12", "Back Drive (N·m)": "0.8", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.11", "Ke (V/kRPM)": "12.5", "Phase to Phase Resistance (mΩ)": "1.8", "Phase to Phase Inductance (μH)": "1.1", "Rotor Inertia (g·cm²)": "32", "Motor Constant (N·m/√W)": "0.15", "Mechanical Time Constant (ms)": "0.83", "Pole Pairs": "14", "Number of Slots": "24", "Winding Type": "Star", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-3P", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "65", "Basic Dynamic Load Rating Cr (N)": "2810", "Basic Static Load Rating C0r (N)": "2760", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "F", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak45-36-kv80-1.webp", "ak45-36-kv80-2.webp", "ak45-36-kv80-3.webp", "ak45-36-kv80-4.webp", "ak45-36-kv80-5.webp"] },
  { id: "ake40-6-kv90", name: "AKE40-6 KV90", brand: "CubeMars", series: "AKE Series", collection: "ake", art: "actuator", size: 0.87, price: 134,
    fit: "1.8 N·m rated and 5.5 N·m peak from a Ф51 x 24.5 mm, 140 g frame, geared 6:1, on 24 V. Kv 90, 260 RPM rated and 330 RPM no-load. CubeMars lists it for exoskeletons and robotic arms.",
    blurb: "The smallest AKE: 140 g and 24.5 mm deep, for 1.8 N·m continuous and 5.5 N·m peak at 9 arcmin of backlash. The weight is the point — on a limb, every gram at the far end is carried by every joint above it.",
    specs: { "Reduction Ratio": "6:1", "Rated Torque (N·m)": "1.8", "OD (mm)": "51", "Weight (g)": "140", "Peak Torque (N·m)": "5.5", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "260", "No-Load Speed (RPM)": "330", "Rated Current (A)": "2.5", "Peak Current (A)": "8", "Maximum Torque Weight Ratio (N·m/kg)": "39.3", "Height (mm)": "24.5", "Max Continuous Power (W)": "50", "Backlash (arcmin)": "9", "Backdrivable Torque (N·m)": "0.05", "Rotor Inertia (g·cm²)": "188.78", "Motor Constant (N·m/√W)": "0.082", "Kv (RPM/V)": "90", "Kt (N·m/A)": "0.12", "Ke (V/kRPM)": "11.1", "Phase Resistance (mΩ)": "1660", "Phase Inductance (μH)": "950", "Pole Pairs": "14", "Number of Slots": "24", "Basic Dynamic Load Rating Cr (N)": "1040", "Basic Static Load Rating C0r (N)": "730", "Noise dB (65cm away the motor)": "65", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "F", "Dielectric Strength": "500V", "Insulation Resistance": "500V 10MΩ", "Driving Way": "FOC", "Application": "Exoskeleton, Robotic Arm" }, images: ["ake40-6-kv90-1.webp", "ake40-6-kv90-2.webp", "ake40-6-kv90-3.webp", "ake40-6-kv90-4.webp", "ake40-6-kv90-5.webp", "ake40-6-kv90-6.webp"],
    downloads: [
      { f: "ake40-6-3d-model-step.zip", t: "3D model, STEP", s: "352 KB" },
      { f: "ake40-6-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "80 KB" }
    ],
    tech: [{ f: "ake40-6-kv90-drawing.webp", t: "Dimensioned drawing" }, { f: "ake40-6-kv90-curve.webp", t: "Performance curve" }],
    video: { v: "ake40-6-kv90.mp4", p: "ake40-6-kv90.webp" } },
  { id: "ake50-8-kv110", name: "AKE50-8 KV110", brand: "CubeMars", series: "AKE Series", collection: "ake", art: "actuator", size: 0.93, price: 190,
    fit: "2.5 N·m rated and 7.5 N·m peak from a Ф61.2 x 22.5 mm, 190 g frame, geared 8:1, on 24 V. Kv 110, 240 RPM rated and 320 RPM no-load. CubeMars lists it for exoskeletons and robotic arms.",
    blurb: "190 g and 22.5 mm deep for 2.5 N·m continuous and 7.5 N·m peak, at the same 9 arcmin of backlash as the rest of the series. The flattest joint CubeMars make at this torque.",
    specs: { "Reduction Ratio": "8:1", "Rated Torque (N·m)": "2.5", "OD (mm)": "61.2", "Weight (g)": "190", "Peak Torque (N·m)": "7.5", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "240", "No-Load Speed (RPM)": "320", "Rated Current (A)": "3", "Peak Current (A)": "9", "Maximum Torque Weight Ratio (N·m/kg)": "39.5", "Height (mm)": "22.5", "Max Continuous Power (W)": "65", "Backlash (arcmin)": "9", "Backdrivable Torque (N·m)": "0.09", "Rotor Inertia (g·cm²)": "153.81", "Motor Constant (N·m/√W)": "0.097", "Kv (RPM/V)": "110", "Kt (N·m/A)": "0.104", "Ke (V/kRPM)": "7", "Phase Resistance (mΩ)": "792", "Phase Inductance (μH)": "560", "Pole Pairs": "14", "Number of Slots": "24", "Basic Dynamic Load Rating Cr (N)": "1100", "Basic Static Load Rating C0r (N)": "840", "Noise dB (65cm away the motor)": "65", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "F", "Dielectric Strength": "500V", "Insulation Resistance": "500V 10MΩ", "Driving Way": "FOC", "Application": "Exoskeleton, Robotic Arm" }, images: ["ake50-8-kv110-1.webp", "ake50-8-kv110-2.webp", "ake50-8-kv110-3.webp", "ake50-8-kv110-4.webp", "ake50-8-kv110-5.webp", "ake50-8-kv110-6.webp"],
    downloads: [
      { f: "ake50-8-3d-model-step.zip", t: "3D model, STEP", s: "377 KB" },
      { f: "ake50-8-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "83 KB" }
    ],
    tech: [{ f: "ake50-8-kv110-drawing.webp", t: "Dimensioned drawing" }, { f: "ake50-8-kv110-curve.webp", t: "Performance curve" }],
    video: { v: "ake50-8-kv110.mp4", p: "ake50-8-kv110.webp" } },
  { id: "ake60-8-kv80", name: "AKE60-8 KV80", brand: "CubeMars", series: "AKE Series", collection: "ake", art: "actuator", size: 0.98, price: 245, driverBoard: "driver-board-for-ake-series", fit: "5 N·m rated and 12.5 N·m peak from a Ф69 x 25 mm, 260 g frame, geared 8:1, on 24 V. Kv 80, 180 RPM rated and 240 RPM no-load. CubeMars lists it for exoskeletons.",
    blurb: "CubeMars' AKE Quasi Direct Drive is the ideal choice for the industrial automation and robotics.",
    specs: { "Reduction Ratio": "8:1", "Rated Power (W)": "95", "Rated Torque (N·m)": "5", "OD (mm)": "69", "Weight (g)": "260", "Peak Torque (N·m)": "12.5", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "180", "No-Load Speed (RPM)": "240", "Rated Current (A)": "4.8", "Peak Current (A)": "12", "Maximum Torque Weight Ratio (N·m/kg)": "46", "Height (mm)": "25", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.13", "Ke (V/kRPM)": "12.5", "Phase to Phase Resistance (mΩ)": "577", "Phase to Phase Inductance (μH)": "704", "Mechanical Time Constant (ms)": "1.2", "Electrical Time Constant (ms)": "1.7", "Pole Pairs": "14 Inertia (g·cm²） 647.39", "Winding Type": "Star", "Operation Ambient Temperature": "(℃) -20℃~50℃", "Driving Way": "FOC", "Application": "Exoskeleton" }, images: ["ake60-8-kv80-1.webp", "ake60-8-kv80-2.webp", "ake60-8-kv80-3.webp", "ake60-8-kv80-4.webp", "ake60-8-kv80-5.webp", "ake60-8-kv80-6.webp"],
    tech: [{ f: "ake60-8-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ake60-8-3d-model-step.zip", t: "3D model, STEP", s: "266 KB" },
      { f: "ake60-8-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "101 KB" }
    ],
    video: { v: "ake60-8-kv80.mp4", p: "ake60-8-kv80.webp" } },
  { id: "aka60-6-kv80", name: "AKA60-6 KV80", brand: "CubeMars", series: "AKA Series", collection: "aka", art: "actuator", size: 0.98, price: 335, driverBoard: "driver-board-for-aka-series",
    fit: "3 N·m rated and 9 N·m peak from a Ф80 x 51.2 mm, 460 g frame, geared 6:1, on 24/48 V. Kv 80, 200/400 RPM rated and 320/640 RPM no-load. CubeMars lists it for wheeled robots and AGVs.",
    blurb: "The AKA series is suitable for applications with high radial loads such as wheeled robots and AGVs. This series of products adopts a completely new structural design scheme.",
    specs: { "Number of Encoder": "1", "Reduction Ratio": "6:1", "Rated Torque (N·m)": "3", "OD (mm)": "80", "Weight (g)": "460", "Peak Torque (N·m)": "9", "Rated Voltage (V)": "24/48", "Motor Constant Km (N·m/√W)": "0.1541", "Rated Speed (RPM)": "200/400", "No-Load Speed (RPM)": "320/640", "Rated Current (A)": "4", "Peak Current (A)": "11.2", "Height (mm)": "51.2", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.11937", "Ke (V/kRPM)": "0.0125", "Phase to Phase Resistance (mΩ)": "595", "Phase to Phase Inductance (μH)": "675", "Inertia (g·cm²)": "331.91", "Mechanical Time Constant (ms)": "2.5", "Electrical Time Constant (ms)": "1.13", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "(℃) -20℃~50℃", "Driving Way": "FOC", "Application": "WheeledRobot, AGV" }, images: ["aka60-6-kv80-1.webp", "aka60-6-kv80-2.webp", "aka60-6-kv80-3.webp", "aka60-6-kv80-4.webp", "aka60-6-kv80-5.webp"],
    tech: [{ f: "aka60-6-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "aka60-6-3d-model-step.zip", t: "3D model, STEP", s: "768 KB" },
      { f: "aka60-6-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "141 KB" },
      { f: "aka-series-product-manual.pdf", t: "Series product manual", s: "996 KB" }
    ],
    video: { v: "aka60-6-kv80.mp4", p: "aka60-6-kv80.webp" } },
  { id: "ak60-6-v3-0-kv80", name: "AK60-6 V3.0 KV80", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.98, price: 335, fit: "3 N·m rated and 9 N·m peak from a Ф79 x 43 mm, 380 g frame, geared 6:1, on 24 V. Kv 80, 233 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK60-6 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "6:1", "Rated Torque (N·m)": "3", "OD (mm)": "79", "Weight (g)": "380", "Peak Torque (N·m)": "9", "Motor Constant Km (N·m/√W)": "0.15", "Rated Voltage (V)": "24/48", "Rated Speed (RPM)": "233/490", "Rated Current (A)": "3.8", "Peak Current (A)": "0.3/11.2", "Maximum Torque Weight Ratio (N·m/kg)": "23.68", "Height (mm)": "43", "Back Drive (N·m)": "0.2", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.135", "Ke (V/kRPM)": "12.5", "Phase to Phase Resistance (mΩ)": "595", "Phase to Phase Inductance (μH)": "676", "Inertia (g·cm²)": "243.5", "Mechanical Time Constant (ms)": "0.81", "Electrical Time Constant (ms)": "0.69", "Pole Pairs": "14", "Winding Type": "Star", "Backlash (°)": "0.55", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "16bit", "CAN Connector": "XT30PW(2+2)-M", "UART Connector": "A1257WR-S-3P", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak60-6-v3-0-kv80-1.webp", "ak60-6-v3-0-kv80-2.webp", "ak60-6-v3-0-kv80-3.webp", "ak60-6-v3-0-kv80-4.webp", "ak60-6-v3-0-kv80-5.webp"],
    tech: [{ f: "ak60-6-v3-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak60-6-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "811 KB" },
      { f: "ak60-6-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "67 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    video: { v: "ak60-6-v3-0-kv80.mp4", p: "ak60-6-v3-0-kv80.webp" } },
  { id: "ak60-6-v1-1-kv140", name: "AK60-6 V1.1 KV140", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.98, price: 335, driverBoard: "driver-board-for-ak-series-ak60-6-v11", fit: "3 N·m rated and 9 N·m peak from a Ф79 x 39.5 mm, 368 g frame, geared 6:1, on 24 V. Kv 140, 420 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK60-6 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "6:1", "Rated Torque (N·m)": "3", "OD (mm)": "79", "Weight (g)": "368", "Peak Torque (N·m)": "9", "Motor Constant Km (N·m/√W)": "0.17", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "420", "Rated Current (A)": "6.5", "Peak Current (A)": "22.7", "Maximum Torque Weight Ratio (N·m/kg)": "24.46", "Height (mm)": "39.5", "Back Drive (N·m)": "0.2", "Kv (RPM/V)": "140", "Kt (N·m/A)": "0.078", "Ke (V/kRPM)": "7.5", "Phase to Phase Resistance (mΩ)": "202", "Phase to Phase Inductance (μH)": "138", "Inertia (g·cm²)": "243.5", "Mechanical Time Constant (ms)": "0.81", "Electrical Time Constant (ms)": "0.68", "Pole Pairs": "14", "Winding Type": "Delta", "Backlash (°)": "0.55", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak60-6-v1-1-kv140-1.webp", "ak60-6-v1-1-kv140-2.webp", "ak60-6-v1-1-kv140-3.webp"],
    tech: [{ f: "ak60-6-v1-1-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak60-6-v1-1-3d-model-step.zip", t: "3D model, STEP", s: "25 KB" },
      { f: "ak60-6-v1-1-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "38 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak60-6-v1-1-kv140.mp4", p: "ak60-6-v1-1-kv140.webp" } },
  { id: "ake80-8-kv30", name: "AKE80-8 KV30", brand: "CubeMars", series: "AKE Series", collection: "ake", art: "actuator", size: 1.12, price: 381, driverBoard: "driver-board-for-ake-series-ake80-8", fit: "12 N·m rated and 30 N·m peak from a Ф87 x 32 mm, 570 g frame, geared 8:1, on 48 V. Kv 30, 150 RPM rated and 195 RPM no-load. CubeMars lists it for exoskeletons.",
    blurb: "CubeMars' AKE Quasi Direct Drive is the ideal choice for the industrial automation and robotics.",
    specs: { "Reduction Ratio": "8:1", "Rated Power (W)": "188", "Rated Torque (N·m)": "12", "OD (mm)": "87", "Weight (g)": "570", "Peak Torque (N·m)": "30", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "150", "No-Load Speed (RPM)": "195", "Rated Current (A)": "4.8", "Peak Current (A)": "12", "Maximum Torque Weight Ratio (N·m/kg)": "52", "Height (mm)": "32", "Kv (RPM/V)": "30", "Kt (N·m/A)": "0.32", "Ke (V/kRPM)": "33", "Phase to Phase Resistance (mΩ)": "870", "Phase to Phase Inductance (μH)": "990", "Mechanical Time Constant (ms)": "2.3", "Electrical Time Constant (ms)": "1.13", "Pole Pairs": "21 Inertia (g·cm²） 143", "Winding Type": "Star", "Operation Ambient Temperature": "(℃) -20℃~50℃", "Driving Way": "FOC", "Application": "Exoskeleton" }, images: ["ake80-8-kv30-1.webp", "ake80-8-kv30-2.webp", "ake80-8-kv30-3.webp", "ake80-8-kv30-4.webp", "ake80-8-kv30-5.webp"],
    tech: [{ f: "ake80-8-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ake80-8-3d-model-step.zip", t: "3D model, STEP", s: "302 KB" },
      { f: "ake80-8-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "101 KB" }
    ],
    video: { v: "ake80-8-kv30.mp4", p: "ake80-8-kv30.webp" } },
  { id: "ak70-9-v3-0-kv60-without-driver", name: "AK70-9 V3.0 KV60 without driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.05, price: 447, driverBoard: "driver-board-for-ak-series-ak70-9-v30", variantGroupName: "AK70-9 V3.0 KV60", variantGroup: "ak70-9-kv60", variantAxis: "Driver board", variantLabel: "Without driver",
    fit: "8.5 N·m rated and 29.2 N·m peak from a Ф89 x 49 mm, 540 g frame, geared 9:1, on 48 V. Kv 60, 260 RPM rated and 320 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The mid-size V3.0 joint, at the ratio where a planetary reducer stops costing much speed — 9:1 on an 89 mm frame. Legs, shoulders, and anything that has to move as well as hold. Supplied without the driver board.",
    specs: { "Reduction Ratio": "9:1", "Rated Torque (N·m)": "8.5", "OD (mm)": "89", "Weight (g)": "540", "Peak Torque (N·m)": "29.2", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "260", "No-Load Speed (RPM)": "320", "Rated Current (A)": "6.25", "Peak Current (A)": "23.8", "Maximum Torque Density (N·m/kg)": "54", "Height (mm)": "49", "Backlash (arcmin)": "18", "Back Drive (N·m)": "0.8", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.159", "Ke (V/kRPM)": "16.7", "Phase to Phase Resistance (mΩ)": "475", "Phase to Phase Inductance (μH)": "408", "Rotor Inertia (g·cm²)": "450", "Motor Constant (N·m/√W)": "0.23", "Mechanical Time Constant (ms)": "1.7", "Pole Pairs": "21", "Number of Slots": "24", "Winding Type": "Delta", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "15bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "50", "Basic Dynamic Load Rating Cr (N)": "1890", "Basic Static Load Rating C0r (N)": "2140", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak70-9-v3-0-kv60-1.webp", "ak70-9-v3-0-kv60-2.webp", "ak70-9-v3-0-kv60-3.webp", "ak70-9-v3-0-kv60-4.webp", "ak70-9-v3-0-kv60-5.webp", "ak70-9-v3-0-kv60-6.webp", "ak70-9-v3-0-kv60-7.webp"],
    downloads: [
      { f: "ak70-9-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "613 KB" },
      { f: "ak70-9-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "148 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    tech: [{ f: "ak70-9-v3-0-kv60-drawing.webp", t: "Dimensioned drawing" }, { f: "ak70-9-v3-0-kv60-wiring.webp", t: "Wiring and pin-out" }],
    video: { v: "ak70-9-v3-0-kv60.mp4", p: "ak70-9-v3-0-kv60.webp" } },
  { id: "ak70-10-kv100-without-driver", name: "AK70-10 KV100 without driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.05, price: 447, driverBoard: "driver-board-for-ak-series-ak70-10", variantGroupName: "AK70-10 KV100", variantGroup: "ak70-10-kv100", variantAxis: "Driver board", variantLabel: "Without driver", fit: "8.3 N·m rated and 24.8 N·m peak from a Ф89 x 50.25 mm, 621 g frame, geared 10:1, on 24 V. Kv 100, 148 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK70-10 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "10:1", "Rated Torque (N·m)": "8.3", "OD (mm)": "89", "Weight (g)": "621", "Peak Torque (N·m)": "24.8", "Motor Constant Km (N·m/√W)": "0.24", "Rated Voltage (V)": "24/48", "Rated Speed (RPM)": "148/310", "Rated Current (A)": "7.2", "Peak Current (A)": "23.2", "Maximum Torque Weight Ratio (N·m/kg)": "47.6", "Height (mm)": "50.25", "Back Drive (N·m)": "0.48", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.123", "Ke (V/kRPM)": "11.2", "Phase to Phase Resistance (mΩ)": "272", "Phase to Phase Inductance (μH)": "113", "Inertia (g·cm²)": "414", "Mechanical Time Constant (ms)": "0.74", "Electrical Time Constant (ms)": "0.42", "Pole Pairs": "21", "Winding Type": "Delta", "Backlash (°)": "0.12", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak70-10-kv100-1.webp", "ak70-10-kv100-2.webp", "ak70-10-kv100-3.webp", "ak70-10-kv100-4.webp"],
    tech: [{ f: "ak70-10-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak70-10-3d-model-step.zip", t: "3D model, STEP", s: "412 KB" },
      { f: "ak70-10-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "66 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak70-10-kv100.mp4", p: "ak70-10-kv100.webp" } },
  { id: "ak70-10-kv100-with-driver", name: "AK70-10 KV100 with driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.05, price: 559, variantGroupName: "AK70-10 KV100", variantGroup: "ak70-10-kv100", variantAxis: "Driver board", variantLabel: "With driver", fit: "8.3 N·m rated and 24.8 N·m peak from a Ф89 x 50.25 mm, 621 g frame, geared 10:1, on 24 V. Kv 100, 148 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK70-10 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "10:1", "Rated Torque (N·m)": "8.3", "OD (mm)": "89", "Weight (g)": "621", "Peak Torque (N·m)": "24.8", "Motor Constant Km (N·m/√W)": "0.24", "Rated Voltage (V)": "24/48", "Rated Speed (RPM)": "148/310", "Rated Current (A)": "7.2", "Peak Current (A)": "23.2", "Maximum Torque Weight Ratio (N·m/kg)": "47.6", "Height (mm)": "50.25", "Back Drive (N·m)": "0.48", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.123", "Ke (V/kRPM)": "11.2", "Phase to Phase Resistance (mΩ)": "272", "Phase to Phase Inductance (μH)": "113", "Inertia (g·cm²)": "414", "Mechanical Time Constant (ms)": "0.74", "Electrical Time Constant (ms)": "0.42", "Pole Pairs": "21", "Winding Type": "Delta", "Backlash (°)": "0.12", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak70-10-kv100-1.webp", "ak70-10-kv100-2.webp", "ak70-10-kv100-3.webp", "ak70-10-kv100-4.webp"],
    tech: [{ f: "ak70-10-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak70-10-3d-model-step.zip", t: "3D model, STEP", s: "412 KB" },
      { f: "ak70-10-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "66 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak70-10-kv100.mp4", p: "ak70-10-kv100.webp" } },
  { id: "ak60-39-v3-0", name: "AK60-39 V3.0", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.98, price: 503,
    fit: "24 N·m rated and 72 N·m peak from a Ф79 x 48.5 mm, 750 g frame, geared 39:1, on 48 V. Kv 80, 70 RPM rated and 98 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "Two planetary stages for a 39:1 reduction, so a 79 mm joint holds what an unreduced one its size could not. Dual magnetic encoders on both sides of the gearbox, and speed, torque, position and MIT modes.",
    specs: { "Reduction Ratio": "39:1", "Rated Torque (N·m)": "24", "OD (mm)": "79", "Weight (g)": "750", "Peak Torque (N·m)": "72", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "70", "No-Load Speed (RPM)": "98", "Rated Current (A)": "4.5", "Peak Current (A)": "17", "Maximum Torque Density (N·m/kg)": "96", "Height (mm)": "48.5", "Backlash (arcmin)": "15", "Back Drive (N·m)": "1.4", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.12", "Ke (V/kRPM)": "12.5", "Phase to Phase Resistance (mΩ)": "600", "Phase to Phase Inductance (μH)": "670", "Rotor Inertia (g·cm²)": "305", "Motor Constant (N·m/√W)": "0.15", "Mechanical Time Constant (ms)": "2.39", "Pole Pairs": "14", "Number of Slots": "24", "Winding Type": "Star", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "21bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "21bit", "CAN Connector": "A1257WR-S-3P", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Basic Dynamic Load Rating Cr (N)": "2000", "Basic Static Load Rating C0r (N)": "2520", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak60-39-v3-0-1.webp", "ak60-39-v3-0-2.webp", "ak60-39-v3-0-3.webp", "ak60-39-v3-0-4.webp", "ak60-39-v3-0-5.webp", "ak60-39-v3-0-6.webp"] ,
    tech: [{ f: "ak60-39-v3-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak60-39-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "1.4 MB" },
      { f: "ak60-39-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "107 KB" },
      { f: "ak60-39-v3-0-driver-3d-model-step.zip", t: "Driver board 3D model, STEP", s: "3.1 MB" },
      { f: "ak60-39-v3-0-driver-installation.pdf", t: "Driver installation", s: "671 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ] },
  { id: "ak80-8-kv60-without-driver", name: "AK80-8 KV60 without driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.12, price: 526, driverBoard: "driver-board-for-ak-series-ak80-8", variantGroupName: "AK80-8 KV60", variantGroup: "ak80-8-kv60", variantAxis: "Driver board", variantLabel: "Without driver", fit: "10 N·m rated and 25 N·m peak from a Ф98 x 43.9 mm, 570 g frame, geared 8:1, on 48 V. Kv 60, 243 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK80-8 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "8:1", "Rated Torque (N·m)": "10", "OD (mm)": "98", "Weight (g)": "570", "Peak Torque (N·m)": "25", "Motor Constant Km (N·m/√W)": "0.30", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "243", "Rated Current (A)": "6.9", "Peak Current (A)": "21", "Maximum Torque Weight Ratio (N·m/kg)": "35", "Height (mm)": "43.9", "Back Drive (N·m)": "0.75", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.199", "Ke (V/kRPM)": "19.8", "Phase to Phase Resistance (mΩ)": "430", "Phase to Phase Inductance (μH)": "214", "Inertia (g·cm²)": "608.6", "Mechanical Time Constant (ms)": "0.66", "Electrical Time Constant (ms)": "0.5", "Pole Pairs": "21", "Winding Type": "Star", "Backlash (°)": "0.38", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "15bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak80-8-kv60-1.webp", "ak80-8-kv60-2.webp", "ak80-8-kv60-3.webp", "ak80-8-kv60-4.webp"],
    tech: [{ f: "ak80-8-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak80-8-3d-model-step.zip", t: "3D model, STEP", s: "22 KB" },
      { f: "ak80-8-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "71 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak80-8-kv60.mp4", p: "ak80-8-kv60.webp" } },
  { id: "ak80-8-kv60-with-driver", name: "AK80-8 KV60 with driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.12, price: 638, variantGroupName: "AK80-8 KV60", variantGroup: "ak80-8-kv60", variantAxis: "Driver board", variantLabel: "With driver", fit: "10 N·m rated and 25 N·m peak from a Ф98 x 43.9 mm, 570 g frame, geared 8:1, on 48 V. Kv 60, 243 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK80-8 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "8:1", "Rated Torque (N·m)": "10", "OD (mm)": "98", "Weight (g)": "570", "Peak Torque (N·m)": "25", "Motor Constant Km (N·m/√W)": "0.30", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "243", "Rated Current (A)": "6.9", "Peak Current (A)": "21", "Maximum Torque Weight Ratio (N·m/kg)": "35", "Height (mm)": "43.9", "Back Drive (N·m)": "0.75", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.199", "Ke (V/kRPM)": "19.8", "Phase to Phase Resistance (mΩ)": "430", "Phase to Phase Inductance (μH)": "214", "Inertia (g·cm²)": "608.6", "Mechanical Time Constant (ms)": "0.66", "Electrical Time Constant (ms)": "0.5", "Pole Pairs": "21", "Winding Type": "Star", "Backlash (°)": "0.38", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "15bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak80-8-kv60-1.webp", "ak80-8-kv60-2.webp", "ak80-8-kv60-3.webp", "ak80-8-kv60-4.webp"],
    tech: [{ f: "ak80-8-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak80-8-3d-model-step.zip", t: "3D model, STEP", s: "22 KB" },
      { f: "ak80-8-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "71 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak80-8-kv60.mp4", p: "ak80-8-kv60.webp" } },
  { id: "ake90-8-kv35", name: "AKE90-8 KV35", brand: "CubeMars", series: "AKE Series", collection: "ake", art: "actuator", size: 1.15, price: 542, driverBoard: "driver-board-for-ake-series-ake90-8",
    fit: "55 N·m rated and 170 N·m peak from a Ф107.5 x 43.5 mm, 1400 g frame, geared 8:1, on 48 V. Kv 35, 120 RPM rated and 210 RPM no-load. CubeMars lists it for exoskeletons.",
    blurb: "CubeMars' AKE90-8 KV35 Quasi Direct Drive is the ideal choice for the industrial automation and robotics.",
    specs: { "Reduction Ratio": "8:1", "Rated Power (W)": "700", "Rated Torque (N·m)": "55", "OD (mm)": "107.5", "Weight (g)": "1400", "Peak Torque (N·m)": "170", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "120", "No-Load Speed (RPM)": "210", "Rated Current (A)": "21", "Peak Current (A)": "72", "Maximum Torque Weight Ratio (N·m/kg)": "121.4", "Height (mm)": "43.5", "Kv (RPM/V)": "35", "Kt (N·m/A)": "0.272", "Ke (V/kRPM)": "0.0285", "Phase to Phase Resistance (mΩ)": "164", "Phase to Phase Inductance (μH)": "235", "Mechanical Time Constant (ms)": "2.18", "Electrical Time Constant (ms)": "1.4329", "Pole Pairs": "21 Inertia (g·cm²） 3377.08", "Winding Type": "Delta", "Operation Ambient Temperature": "(℃) -20℃~50℃", "Driving Way": "FOC", "Application": "Exoskeleton" }, images: ["ake90-8-kv35-1.webp", "ake90-8-kv35-2.webp", "ake90-8-kv35-3.webp", "ake90-8-kv35-4.webp", "ake90-8-kv35-5.webp"],
    tech: [{ f: "ake90-8-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ake90-8-3d-model-step.zip", t: "3D model, STEP", s: "375 KB" },
      { f: "ake90-8-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "52 KB" }
    ],
    video: { v: "ake90-8-kv35.mp4", p: "ake90-8-kv35.webp" } },
  { id: "ak70-9-v3-0-kv60-with-driver", name: "AK70-9 V3.0 KV60 with driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.05, price: 559, variantGroupName: "AK70-9 V3.0 KV60", variantGroup: "ak70-9-kv60", variantAxis: "Driver board", variantLabel: "With driver",
    fit: "8.5 N·m rated and 29.2 N·m peak from a Ф89 x 49 mm, 540 g frame, geared 9:1, on 48 V. Kv 60, 260 RPM rated and 320 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The mid-size V3.0 joint, at the ratio where a planetary reducer stops costing much speed — 9:1 on an 89 mm frame. Legs, shoulders, and anything that has to move as well as hold. Supplied with the driver board fitted.",
    specs: { "Reduction Ratio": "9:1", "Rated Torque (N·m)": "8.5", "OD (mm)": "89", "Weight (g)": "540", "Peak Torque (N·m)": "29.2", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "260", "No-Load Speed (RPM)": "320", "Rated Current (A)": "6.25", "Peak Current (A)": "23.8", "Maximum Torque Density (N·m/kg)": "54", "Height (mm)": "49", "Backlash (arcmin)": "18", "Back Drive (N·m)": "0.8", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.159", "Ke (V/kRPM)": "16.7", "Phase to Phase Resistance (mΩ)": "475", "Phase to Phase Inductance (μH)": "408", "Rotor Inertia (g·cm²)": "450", "Motor Constant (N·m/√W)": "0.23", "Mechanical Time Constant (ms)": "1.7", "Pole Pairs": "21", "Number of Slots": "24", "Winding Type": "Delta", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "15bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "50", "Basic Dynamic Load Rating Cr (N)": "1890", "Basic Static Load Rating C0r (N)": "2140", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak70-9-kv60-1.webp", "ak70-9-kv60-2.webp", "ak70-9-kv60-3.webp", "ak70-9-kv60-4.webp", "ak70-9-kv60-5.webp", "ak70-9-kv60-6.webp", "ak70-9-kv60-7.webp"],
    tech: [{ f: "ak70-9-v3-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak70-9-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "613 KB" },
      { f: "ak70-9-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "148 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    video: { v: "ak70-9-kv60.mp4", p: "ak70-9-kv60.webp" } },
  { id: "ak80-9-v3-0-kv100-without-driver", name: "AK80-9 V3.0 KV100 without driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.12, price: 537, driverBoard: "driver-board-for-ak-series-ak80-9-v30", variantGroupName: "AK80-9 V3.0 KV100", variantGroup: "ak80-9-v3-0-kv100", variantAxis: "Driver board", variantLabel: "Without driver", fit: "9 N·m rated and 22 N·m peak from a Ф98 x 38.5 mm, 490 g frame, geared 9:1, on 48 V. Kv 100, 390 RPM rated and 570 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The current revision of the AK80-9: 16-bit encoder, an NTC temperature sensor the original does not have, and more current headroom (28 A peak against 22.3 A) in the same 98 mm envelope.",
    specs: { "Reduction Ratio": "9:1", "Rated Torque (N·m)": "9", "OD (mm)": "98", "Weight (g)": "490", "Peak Torque (N·m)": "22", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "390", "No-Load Speed (RPM)": "570", "Rated Current (A)": "12", "Peak Current (A)": "28", "Maximum Torque Density (N·m/kg)": "44.9", "Height (mm)": "38.5", "Backlash (arcmin)": "15", "Back Drive (N·m)": "0.51", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.095", "Ke (V/kRPM)": "10", "Phase to Phase Resistance (mΩ)": "160", "Phase to Phase Inductance (μH)": "116", "Rotor Inertia (g·cm²)": "579", "Motor Constant (N·m/√W)": "0.2387", "Mechanical Time Constant (ms)": "0.725", "Pole Pairs": "21", "Number of Slots": "36", "Winding Type": "Delta", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "16bit", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "60", "Basic Dynamic Load Rating Cr (N)": "2760", "Basic Static Load Rating C0r (N)": "2810", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak80-9-v3-0-kv100-1.webp", "ak80-9-v3-0-kv100-2.webp", "ak80-9-v3-0-kv100-3.webp", "ak80-9-v3-0-kv100-4.webp", "ak80-9-v3-0-kv100-5.webp"],
    tech: [{ f: "ak80-9-v3-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak80-9-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "2.0 MB" },
      { f: "ak80-9-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "104 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ] },
  { id: "ak80-9-v3-0-kv100-with-driver", name: "AK80-9 V3.0 KV100 with driver", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.12, price: 649, variantGroupName: "AK80-9 V3.0 KV100", variantGroup: "ak80-9-v3-0-kv100", variantAxis: "Driver board", variantLabel: "With driver", fit: "9 N·m rated and 22 N·m peak from a Ф98 x 38.5 mm, 490 g frame, geared 9:1, on 48 V. Kv 100, 390 RPM rated and 570 RPM no-load. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The current revision of the AK80-9: 16-bit encoder, an NTC temperature sensor the original does not have, and more current headroom (28 A peak against 22.3 A) in the same 98 mm envelope.",
    specs: { "Reduction Ratio": "9:1", "Rated Torque (N·m)": "9", "OD (mm)": "98", "Weight (g)": "490", "Peak Torque (N·m)": "22", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "390", "No-Load Speed (RPM)": "570", "Rated Current (A)": "12", "Peak Current (A)": "28", "Maximum Torque Density (N·m/kg)": "44.9", "Height (mm)": "38.5", "Backlash (arcmin)": "15", "Back Drive (N·m)": "0.51", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.095", "Ke (V/kRPM)": "10", "Phase to Phase Resistance (mΩ)": "160", "Phase to Phase Inductance (μH)": "116", "Rotor Inertia (g·cm²)": "579", "Motor Constant (N·m/√W)": "0.2387", "Mechanical Time Constant (ms)": "0.725", "Pole Pairs": "21", "Number of Slots": "36", "Winding Type": "Delta", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "16bit", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "60", "Basic Dynamic Load Rating Cr (N)": "2760", "Basic Static Load Rating C0r (N)": "2810", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "C", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak80-9-v3-0-kv100-1.webp", "ak80-9-v3-0-kv100-2.webp", "ak80-9-v3-0-kv100-3.webp", "ak80-9-v3-0-kv100-4.webp", "ak80-9-v3-0-kv100-5.webp"],
    tech: [{ f: "ak80-9-v3-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak80-9-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "2.0 MB" },
      { f: "ak80-9-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "104 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ] },
  { id: "aka10-9-kv60", name: "AKA10-9 KV60", brand: "CubeMars", series: "AKA Series", collection: "aka", art: "actuator", size: 0.62, price: 895, driverBoard: "driver-board-for-aka-series-aka10-9",
    fit: "18 N·m rated and 53 N·m peak from a Ф100 x 70 mm, 1060 g frame, geared 9:1, on 48 V. Kv 60, 109 RPM rated and 320 RPM no-load. CubeMars lists it for wheeled robots and AGVs.",
    blurb: "The AKA series is suitable for applications with high radial loads, such as wheeled robots and AGVs.",
    specs: { "Number of Encoder": "1", "Reduction Ratio": "9:1", "Rated Torque (N·m)": "18", "OD (mm)": "100", "Weight (g)": "1060", "Peak Torque (N·m)": "53", "Rated Voltage (V)": "48", "Motor Constant Km (N·m/√W)": "0.32", "Rated Speed (RPM)": "109", "No-Load Speed (RPM)": "320", "Rated Current (A)": "10.6", "Peak Current (A)": "32", "Height (mm)": "70", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.16", "Ke (V/kRPM)": "0.0167", "Phase to Phase Resistance (mΩ)": "248", "Phase to Phase Inductance (μH)": "235", "Inertia (g·cm²)": "1002", "Mechanical Time Constant (ms)": "1.90", "Electrical Time Constant (ms)": "0.94", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "(℃) -20℃~50℃", "Driving Way": "FOC", "Application": "WheeledRobot, AGV" }, images: ["aka10-9-kv60-1.webp", "aka10-9-kv60-2.webp", "aka10-9-kv60-3.webp", "aka10-9-kv60-4.webp", "aka10-9-kv60-5.webp", "aka10-9-kv60-6.webp"],
    tech: [{ f: "aka10-9-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "aka10-9-3d-model-step.zip", t: "3D model, STEP", s: "905 KB" },
      { f: "aka10-9-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "210 KB" },
      { f: "aka-series-product-manual.pdf", t: "Series product manual", s: "996 KB" }
    ],
    video: { v: "aka10-9-kv60.mp4", p: "aka10-9-kv60.webp" } },
  { id: "ak10-9-v3-0-kv60", name: "AK10-9 V3.0 KV60", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.62, price: 895, fit: "18 N·m rated and 53 N·m peak from a Ф98 x 61.7 mm, 940 g frame, geared 9:1, on 48 V. Kv 60, 235 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK10-9 V3.0 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "9:1", "Rated Torque (N·m)": "18", "OD (mm)": "98", "Weight (g)": "940", "Peak Torque (N·m)": "53", "Motor Constant Km (N·m/√W)": "0.32", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "235", "Rated Current (A)": "10.7", "Peak Current (A)": "31.9", "Maximum Torque Weight Ratio (N·m/kg)": "86", "Height (mm)": "61.7", "Back Drive (N·m)": "0.8", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.16", "Ke (V/kRPM)": "16.7", "Phase to Phase Resistance (mΩ)": "248", "Phase to Phase Inductance (μH)": "213", "Inertia (g·cm²)": "1002", "Mechanical Time Constant (ms)": "0.5", "Electrical Time Constant (ms)": "0.93", "Pole Pairs": "21", "Winding Type": "Star", "Backlash (°)": "0.33", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "21bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "15bit", "CAN Connector": "XT30PW(2+2)-M", "UART Connector": "A1257WR-S-3P", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak10-9-v3-0-kv60-1.webp", "ak10-9-v3-0-kv60-2.webp", "ak10-9-v3-0-kv60-3.webp", "ak10-9-v3-0-kv60-4.webp", "ak10-9-v3-0-kv60-5.webp"],
    tech: [{ f: "ak10-9-v3-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak10-9-v3-0-3d-model-step.zip", t: "3D model, STEP", s: "3.4 MB" },
      { f: "ak10-9-v3-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "76 KB" },
      { f: "ak-series-v3-driver-software-manual.pdf", t: "Driver software manual", s: "2.3 MB" },
      { f: "ak-series-v3-arduino-demo.zip", t: "Arduino demo", s: "2 KB" }
    ],
    video: { v: "ak10-9-v3-0-kv60.mp4", p: "ak10-9-v3-0-kv60.webp" } },
  { id: "ak10-9-v2-0-kv60", name: "AK10-9 V2.0 KV60", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 0.62, price: 895, driverBoard: "driver-board-for-ak-series-ak10-9-v20", fit: "18 N·m rated and 48 N·m peak from a Ф98 x 61.7 mm, 960 g frame, geared 9:1, on 24 V. Kv 60, 109 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK10-9 V2.0 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "9:1", "Rated Torque (N·m)": "18", "OD (mm)": "98", "Weight (g)": "960", "Peak Torque (N·m)": "48", "Motor Constant Km (N·m/√W)": "0.45", "Rated Voltage (V)": "24/48", "Rated Speed (RPM)": "109/228", "Rated Current (A)": "10.6", "Peak Current (A)": "29.8", "Maximum Torque Weight Ratio (N·m/kg)": "50", "Height (mm)": "61.7", "Back Drive (N·m)": "0.8", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.198", "Ke (V/kRPM)": "17.2", "Phase to Phase Resistance (mΩ)": "195", "Phase to Phase Inductance (μH)": "181", "Inertia (g·cm²)": "1002", "Mechanical Time Constant (ms)": "0.50", "Electrical Time Constant (ms)": "0.93", "Pole Pairs": "21", "Winding Type": "Star", "Backlash (°)": "0.33", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "15bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak10-9-v2-0-kv60-1.webp", "ak10-9-v2-0-kv60-2.webp", "ak10-9-v2-0-kv60-3.webp", "ak10-9-v2-0-kv60-4.webp"],
    tech: [{ f: "ak10-9-v2-0-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak10-9-v2-0-3d-model-step.zip", t: "3D model, STEP", s: "309 KB" },
      { f: "ak10-9-v2-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "56 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak10-9-v2-0-kv60.mp4", p: "ak10-9-v2-0-kv60.webp" } },
  { id: "ak80-64-kv80", name: "AK80-64 KV80", brand: "CubeMars", series: "AK Series", collection: "ak", art: "actuator", size: 1.12, price: 1109, fit: "The highest-torque AK: 48 N·m rated and 120 N·m peak from a Ф98 x 61.9 mm, 850 g frame, geared 64:1, on 24 V. Kv 80, 23 RPM rated. CubeMars lists it for legged robots, exoskeletons and AGVs.",
    blurb: "The AK80-64 actuator integrates a high-performance brushless DC motor, a self-developed planetary reducer, an encoder, and an integrated drive, enabling smooth operation with high torque.",
    specs: { "Reduction Ratio": "64:1", "Rated Torque (N·m)": "48", "OD (mm)": "98", "Weight (g)": "850", "Peak Torque (N·m)": "120", "Motor Constant Km (N·m/√W)": "0.29", "Rated Voltage (V)": "24/48", "Rated Speed (RPM)": "23/48", "Rated Current (A)": "7", "Peak Current (A)": "19", "Maximum Torque Weight Ratio (N·m/kg)": "141.2", "Height (mm)": "61.9", "Back Drive (N·m)": "4.7", "Kv (RPM/V)": "80", "Kt (N·m/A)": "0.136", "Ke (V/kRPM)": "13.7", "Phase to Phase Resistance (mΩ)": "220", "Phase to Phase Inductance (μH)": "133.5", "Inertia (g·cm²)": "564.5", "Mechanical Time Constant (ms)": "0.67", "Electrical Time Constant (ms)": "0.61", "Pole Pairs": "21", "Winding Type": "Delta", "Backlash (°)": "0.18", "Number of Encoder": "1", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "14bit", "CAN Connector": "A1257WR-S-4P", "UART Connector": "A1257WR-S-4P", "Power Connector": "XT30PW-M", "Temperature Sensor": "NTC MF51B 103F3950", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["ak80-64-kv80-1.webp", "ak80-64-kv80-2.webp", "ak80-64-kv80-3.webp", "ak80-64-kv80-4.webp", "ak80-64-kv80-5.webp"],
    tech: [{ f: "ak80-64-drawing.webp", t: "Dimensioned drawing" }],
    downloads: [
      { f: "ak80-64-3d-model-step.zip", t: "3D model, STEP", s: "20 KB" },
      { f: "ak80-64-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "47 KB" },
      { f: "ak-series-v2-driver-manual.pdf", t: "Driver manual", s: "1.9 MB" }
    ],
    video: { v: "ak80-64-kv80.mp4", p: "ak80-64-kv80.webp" } },
  { id: "akh70-16-v1-0-kv41", name: "AKH70-16 V1.0 KV41", brand: "CubeMars", series: "AKH Series", collection: "akh", art: "hollow", size: 1.05, price: 670, driverBoard: "driver-board-for-akh-series",
    fit: "26 N·m rated and 85 N·m peak from a Ф90 x 60.5 mm, 879 g frame, on 48 V. 16:1 through a hollow output, 12 arcmin backlash, two 21-bit encoders.",
    blurb: "A two-stage 16:1 hollow-shaft joint. Power and signal run through the middle of the output rather than around the outside of it, which is what lets an arm keep rotating without a service loop.",
    specs: { "Reduction Ratio": "16:1", "Rated Torque (N·m)": "26", "OD (mm)": "90", "Weight (g)": "879", "Peak Torque (N·m)": "85", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "90", "No-Load Speed (RPM)": "105", "Rated Current (A)": "6.5", "Peak Current (A)": "23", "Maximum Torque Density (N·m/kg)": "88.74", "Height (mm)": "60.5", "Backlash (arcmin)": "12", "Back Drive (N·m)": "0.78", "Kv (RPM/V)": "41", "Kt (N·m/A)": "0.23", "Ke (V/kRPM)": "2.4", "Phase to Phase Resistance (mΩ)": "0.56", "Phase to Phase Inductance (μH)": "0.6", "Rotor Inertia (g·cm²)": "1170", "Motor Constant (N·m/√W)": "0.31", "Mechanical Time Constant (ms)": "2.28", "Pole Pairs": "21", "Number of Slots": "36", "Winding Type": "Delta", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "21bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "21bit", "CAN Connector": "XT30PW(2+2)-M", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW(2+2)-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "65", "Basic Dynamic Load Rating Cr (N)": "6350", "Basic Static Load Rating C0r (N)": "5550", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "F", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["akh70-16-v1-0-kv41-1.webp", "akh70-16-v1-0-kv41-2.webp", "akh70-16-v1-0-kv41-3.webp", "akh70-16-v1-0-kv41-4.webp", "akh70-16-v1-0-kv41-5.webp"],
    downloads: [
      { f: "akh70-16-v1-0-3d-model-step.zip", t: "3D model, STEP", s: "1.7 MB" },
      { f: "akh70-16-v1-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "222 KB" }
    ],
    tech: [{ f: "akh70-16-v1-0-kv41-wiring.webp", t: "Wiring and pin-out" }],
    video: { v: "akh70-16-v1-0-kv41.mp4", p: "akh70-16-v1-0-kv41.webp" } },
  { id: "akh70-48-v1-0-kv41", name: "AKH70-48 V1.0 KV41", brand: "CubeMars", series: "AKH Series", collection: "akh", art: "hollow", size: 1.05, price: 782, driverBoard: "driver-board-for-akh-series-akh70-48",
    fit: "74 N·m rated and 222 N·m peak from a Ф90 x 81.5 mm, 1396 g frame, on 48 V. 48:1 through a hollow output, 12 arcmin backlash, two 21-bit encoders.",
    blurb: "Three planetary stages for 48:1, through a hollow output shaft. Dual encoders on both sides of the gearbox, so the controller sees the load and not just the motor.",
    specs: { "Reduction Ratio": "48:1", "Rated Torque (N·m)": "74", "OD (mm)": "90", "Weight (g)": "1396", "Peak Torque (N·m)": "222", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "28", "No-Load Speed (RPM)": "35", "Rated Current (A)": "6", "Peak Current (A)": "21", "Maximum Torque Density (N·m/kg)": "159", "Height (mm)": "81.5", "Backlash (arcmin)": "12", "Back Drive (N·m)": "2.22", "Kv (RPM/V)": "41", "Kt (N·m/A)": "0.23", "Ke (V/kRPM)": "2.4", "Phase to Phase Resistance (mΩ)": "0.56", "Phase to Phase Inductance (μH)": "0.6", "Rotor Inertia (g·cm²)": "1170", "Motor Constant (N·m/√W)": "0.31", "Mechanical Time Constant (ms)": "2.28", "Pole Pairs": "21", "Number of Slots": "36", "Winding Type": "Delta", "Number of Encoder": "2", "Inner Loop Encoder Type": "Magnetic Encoder", "Inner Ring Encoder Resolution": "21bit", "Outer Ring Encoder Type": "Magnetic Encoder", "Outer Ring Encoder Resolution": "21bit", "CAN Connector": "XT30PW(2+2)-M", "UART Connector": "A1257WR-S-3P", "Power Connector": "XT30PW(2+2)-M", "Temperature Sensor": "NTC MF51B 103F3950", "Noise dB (65cm away the motor)": "65", "Basic Dynamic Load Rating Cr (N)": "5680", "Basic Static Load Rating C0r (N)": "8680", "Operation Ambient Temperature": "-20℃~50℃", "Insulation Level": "F", "Driving Way": "FOC", "Application": "Legged Robot, Exoskeleton, AGV" }, images: ["akh70-48-v1-0-kv41-1.webp", "akh70-48-v1-0-kv41-2.webp", "akh70-48-v1-0-kv41-3.webp", "akh70-48-v1-0-kv41-4.webp", "akh70-48-v1-0-kv41-5.webp"],
    downloads: [
      { f: "akh70-48-v1-0-3d-model-step.zip", t: "3D model, STEP", s: "1.7 MB" },
      { f: "akh70-48-v1-0-2d-drawing.pdf", t: "2D drawing, dimensioned", s: "206 KB" }
    ],
    tech: [{ f: "akh70-48-v1-0-kv41-wiring.webp", t: "Wiring and pin-out" }],
    video: { v: "akh70-48-v1-0-kv41.mp4", p: "akh70-48-v1-0-kv41.webp" } },
  { id: "gl30-kv290-without-encoder", name: "GL30 KV290 without encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.76, price: 57, variantGroupName: "GL30 KV290", variantGroup: "gl30-kv290", variantAxis: "Encoder", variantLabel: "Without encoder", fit: "The smallest GL: 80 mN·m rated and 280 mN·m peak from a Ф34.5 x 15.7 mm, 41 g frame, on 12 V. Kv 290, 1990 RPM rated and 3060 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.08", "OD (mm)": "34.5", "Weight (g)": "41", "Peak Torque (N·m)": "0.28", "Rated Voltage (V)": "12", "Rated Speed (RPM)": "1990", "No-Load Speed (RPM)": "3060", "Rated Current (A)": "2.13", "Peak Current (A)": "7.4", "Maximum Torque Weight Ratio (N·m/kg)": "6.83", "Height (mm)": "15.7", "Kv (RPM/V)": "290", "Kt (N·m/A)": "0.038", "Ke (V/kRPM)": "3.73", "Phase to Phase Resistance (mΩ)": "1530", "Phase to Phase Inductance (μH)": "330", "Inertia (g·cm²)": "24.2", "Mechanical Time Constant (ms)": "2.56", "Electrical Time Constant (ms)": "0.22", "Pole Pairs": "7", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl30-kv290-1.webp", "gl30-kv290-2.webp", "gl30-kv290-3.webp", "gl30-kv290-4.webp", "gl30-kv290-5.webp"],
    tech: [{ f: "gl30-kv290-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl30-kv290.mp4", p: "gl30-kv290.webp" } },
  { id: "gl30-kv290-with-encoder", name: "GL30 KV290 with encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.76, price: 85, variantGroupName: "GL30 KV290", variantGroup: "gl30-kv290", variantAxis: "Encoder", variantLabel: "With encoder", fit: "The smallest GL: 80 mN·m rated and 280 mN·m peak from a Ф34.5 x 15.7 mm, 41 g frame, on 12 V. Kv 290, 1990 RPM rated and 3060 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.08", "OD (mm)": "34.5", "Weight (g)": "41", "Peak Torque (N·m)": "0.28", "Rated Voltage (V)": "12", "Rated Speed (RPM)": "1990", "No-Load Speed (RPM)": "3060", "Rated Current (A)": "2.13", "Peak Current (A)": "7.4", "Maximum Torque Weight Ratio (N·m/kg)": "6.83", "Height (mm)": "15.7", "Kv (RPM/V)": "290", "Kt (N·m/A)": "0.038", "Ke (V/kRPM)": "3.73", "Phase to Phase Resistance (mΩ)": "1530", "Phase to Phase Inductance (μH)": "330", "Inertia (g·cm²)": "24.2", "Mechanical Time Constant (ms)": "2.56", "Electrical Time Constant (ms)": "0.22", "Pole Pairs": "7", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl30-kv290-1.webp", "gl30-kv290-2.webp", "gl30-kv290-3.webp", "gl30-kv290-4.webp", "gl30-kv290-5.webp"],
    tech: [{ f: "gl30-kv290-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl30-kv290.mp4", p: "gl30-kv290.webp" } },
  { id: "gl35-kv100-without-encoder", name: "GL35 KV100 without encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.8, price: 62, variantGroupName: "GL35 KV100", variantGroup: "gl35-kv100", variantAxis: "Encoder", variantLabel: "Without encoder", fit: "150 mN·m rated and 460 mN·m peak from a Ф41.8 x 21 mm, 90 g frame, on 16 V. Kv 100, 815 RPM rated and 1320 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.15", "OD (mm)": "41.8", "Weight (g)": "90", "Peak Torque (N·m)": "0.46", "Rated Voltage (V)": "16", "Rated Speed (RPM)": "815", "No-Load Speed (RPM)": "1320", "Rated Current (A)": "1.3", "Peak Current (A)": "4", "Maximum Torque Weight Ratio (N·m/kg)": "5.11", "Height (mm)": "21", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.115", "Ke (V/kRPM)": "11.54", "Phase to Phase Resistance (mΩ)": "3600", "Phase to Phase Inductance (μH)": "2100", "Inertia (g·cm²)": "61", "Mechanical Time Constant (ms)": "1.66", "Electrical Time Constant (ms)": "0.58", "Pole Pairs": "7", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl35-kv100-1.webp", "gl35-kv100-2.webp", "gl35-kv100-3.webp", "gl35-kv100-4.webp", "gl35-kv100-5.webp"],
    tech: [{ f: "gl35-kv100-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl35-kv100.mp4", p: "gl35-kv100.webp" } },
  { id: "gl35-kv100-with-encoder", name: "GL35 KV100 with encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.8, price: 90, variantGroupName: "GL35 KV100", variantGroup: "gl35-kv100", variantAxis: "Encoder", variantLabel: "With encoder", fit: "150 mN·m rated and 460 mN·m peak from a Ф41.8 x 21 mm, 90 g frame, on 16 V. Kv 100, 815 RPM rated and 1320 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.15", "OD (mm)": "41.8", "Weight (g)": "90", "Peak Torque (N·m)": "0.46", "Rated Voltage (V)": "16", "Rated Speed (RPM)": "815", "No-Load Speed (RPM)": "1320", "Rated Current (A)": "1.3", "Peak Current (A)": "4", "Maximum Torque Weight Ratio (N·m/kg)": "5.11", "Height (mm)": "21", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.115", "Ke (V/kRPM)": "11.54", "Phase to Phase Resistance (mΩ)": "3600", "Phase to Phase Inductance (μH)": "2100", "Inertia (g·cm²)": "61", "Mechanical Time Constant (ms)": "1.66", "Electrical Time Constant (ms)": "0.58", "Pole Pairs": "7", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl35-kv100-1.webp", "gl35-kv100-2.webp", "gl35-kv100-3.webp", "gl35-kv100-4.webp", "gl35-kv100-5.webp"],
    tech: [{ f: "gl35-kv100-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl35-kv100.mp4", p: "gl35-kv100.webp" } },
  { id: "gl40-kv70-without-encoder", name: "GL40 KV70 without encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.84, price: 82, variantGroupName: "GL40 KV70", variantGroup: "gl40-kv70", variantAxis: "Encoder", variantLabel: "Without encoder", fit: "250 mN·m rated and 500 mN·m peak from a Ф46.5 x 21.5 mm, 107 g frame, on 16 V. Kv 70, 430 RPM rated and 1015 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.25", "OD (mm)": "46.5", "Weight (g)": "107", "Peak Torque (N·m)": "0.5", "Rated Voltage (V)": "16", "Rated Speed (RPM)": "430", "No-Load Speed (RPM)": "1015", "Rated Current (A)": "1.62", "Peak Current (A)": "3.3", "Maximum Torque Weight Ratio (N·m/kg)": "4.67", "Height (mm)": "21.5", "Kv (RPM/V)": "70", "Kt (N·m/A)": "0.150", "Ke (V/kRPM)": "15.00", "Phase to Phase Resistance (mΩ)": "4500", "Phase to Phase Inductance (μH)": "1800", "Inertia (g·cm²)": "74", "Mechanical Time Constant (ms)": "1.48", "Electrical Time Constant (ms)": "0.40", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl40-kv70-1.webp", "gl40-kv70-2.webp", "gl40-kv70-3.webp", "gl40-kv70-4.webp"],
    tech: [{ f: "gl40-kv70-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl40-kv70.mp4", p: "gl40-kv70.webp" } },
  { id: "gl40-kv70-with-encoder", name: "GL40 KV70 with encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.84, price: 110, variantGroupName: "GL40 KV70", variantGroup: "gl40-kv70", variantAxis: "Encoder", variantLabel: "With encoder", fit: "250 mN·m rated and 500 mN·m peak from a Ф46.5 x 21.5 mm, 107 g frame, on 16 V. Kv 70, 430 RPM rated and 1015 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.25", "OD (mm)": "46.5", "Weight (g)": "107", "Peak Torque (N·m)": "0.5", "Rated Voltage (V)": "16", "Rated Speed (RPM)": "430", "No-Load Speed (RPM)": "1015", "Rated Current (A)": "1.62", "Peak Current (A)": "3.3", "Maximum Torque Weight Ratio (N·m/kg)": "4.67", "Height (mm)": "21.5", "Kv (RPM/V)": "70", "Kt (N·m/A)": "0.150", "Ke (V/kRPM)": "15.00", "Phase to Phase Resistance (mΩ)": "4500", "Phase to Phase Inductance (μH)": "1800", "Inertia (g·cm²)": "74", "Mechanical Time Constant (ms)": "1.48", "Electrical Time Constant (ms)": "0.40", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl40-kv70-1.webp", "gl40-kv70-2.webp", "gl40-kv70-3.webp", "gl40-kv70-4.webp"],
    tech: [{ f: "gl40-kv70-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl40-kv70.mp4", p: "gl40-kv70.webp" } },
  { id: "gl60-kv25-without-encoder", name: "GL60 KV25 without encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.98, price: 122, variantGroupName: "GL60 KV25", variantGroup: "gl60-kv25", variantAxis: "Encoder", variantLabel: "Without encoder", fit: "600 mN·m rated and 1.75 N·m peak from a Ф69 x 22.3 mm, 230 g frame, on 24 V. Kv 25, 310 RPM rated and 516 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.6", "OD (mm)": "69", "Weight (g)": "230", "Peak Torque (N·m)": "1.75", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "310", "No-Load Speed (RPM)": "516", "Rated Current (A)": "1.35", "Peak Current (A)": "4", "Maximum Torque Weight Ratio (N·m/kg)": "7.61", "Height (mm)": "22.3", "Kv (RPM/V)": "25", "Kt (N·m/A)": "0.450", "Ke (V/kRPM)": "44.30", "Phase to Phase Resistance (mΩ)": "5500", "Phase to Phase Inductance (μH)": "2720", "Inertia (g·cm²)": "355", "Mechanical Time Constant (ms)": "0.96", "Electrical Time Constant (ms)": "0.49", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl60-kv25-1.webp", "gl60-kv25-2.webp"],
    tech: [{ f: "gl60-kv25-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl60-kv25.mp4", p: "gl60-kv25.webp" } },
  { id: "gl60-kv25-with-encoder", name: "GL60 KV25 with encoder", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.98, price: 150, variantGroupName: "GL60 KV25", variantGroup: "gl60-kv25", variantAxis: "Encoder", variantLabel: "With encoder", fit: "600 mN·m rated and 1.75 N·m peak from a Ф69 x 22.3 mm, 230 g frame, on 24 V. Kv 25, 310 RPM rated and 516 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "0.6", "OD (mm)": "69", "Weight (g)": "230", "Peak Torque (N·m)": "1.75", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "310", "No-Load Speed (RPM)": "516", "Rated Current (A)": "1.35", "Peak Current (A)": "4", "Maximum Torque Weight Ratio (N·m/kg)": "7.61", "Height (mm)": "22.3", "Kv (RPM/V)": "25", "Kt (N·m/A)": "0.450", "Ke (V/kRPM)": "44.30", "Phase to Phase Resistance (mΩ)": "5500", "Phase to Phase Inductance (μH)": "2720", "Inertia (g·cm²)": "355", "Mechanical Time Constant (ms)": "0.96", "Electrical Time Constant (ms)": "0.49", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl60-kv25-1.webp", "gl60-kv25-2.webp"],
    tech: [{ f: "gl60-kv25-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl60-kv25.mp4", p: "gl60-kv25.webp" } },
  { id: "gl40-kv82-5", name: "GL40Ⅱ KV82.5", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.84, price: 150,
    fit: "250 mN·m rated and 680 mN·m peak from a Ф46.1 x 33.5 mm, 112 g frame, on 16 V. Kv 82.5, 697 RPM rated and 1388 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "The GL40ll series motors, specifically engineered for premium gimbal systems, excel in both gimbals and autonomous driving applications. Advancing from the GL series, the GL40ll series incorporates a cutting-edge electromagnetic and structural design.",
    specs: { "Rated Torque (N·m)": "0.25", "OD (mm)": "46.1", "Weight (g)": "112", "Peak Torque (N·m)": "0.68", "Rated Voltage (V)": "16", "Rated Speed (RPM)": "697", "No-Load Speed (RPM)": "1388", "Rated Current (A)": "1.88", "Peak Current (A)": "5.22", "Maximum Torque Weight Ratio (N·m/kg)": "60.71", "Height (mm)": "33.5", "Kv (RPM/V)": "82.5", "Kt (N·m/A)": "0.11", "Ke (V/kRPM)": "0.0115", "Phase to Phase Resistance (mΩ)": "3000", "Phase to Phase Inductance (μH)": "1320", "Inertia (g·cm²)": "0.794578", "Mechanical Time Constant (ms)": "2.045", "Electrical Time Constant (ms)": "0.44", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl40-kv82-5-1.webp", "gl40-kv82-5-2.webp", "gl40-kv82-5-3.webp", "gl40-kv82-5-4.webp", "gl40-kv82-5-5.webp", "gl40-kv82-5-6.webp"] },
  { id: "gl60-kv28", name: "GL60 Ⅱ KV28", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 0.98, price: 187,
    fit: "600 mN·m rated and 1 N·m peak from a Ф70.5 x 33.6 mm, 276 g frame. 153 RPM rated. CubeMars lists it for gimbals and radar.",
    blurb: "The GLII series motors are specifically designed for high-end gimbal systems. With outstanding performance and innovative technology, they are widely used in high-precision control scenarios such as gimbal systems and autonomous driving.",
    specs: { "Rated Torque (N·m)": "0.6", "OD (mm)": "70.5", "Weight (g)": "276", "Peak Torque (N·m)": "1", "Rated Speed (RPM)": "153", "Rated Current (A)": "1.56", "Peak Current (A)": "2.75", "Height (mm)": "33.6", "Rotor Inertia (g·cm²)": "401.086", "Application": "Gimbal, Radar Bearings Imported 6705 ZZ" }, images: ["gl60-kv28-1.webp", "gl60-kv28-2.webp", "gl60-kv28-3.webp", "gl60-kv28-4.webp", "gl60-kv28-5.webp", "gl60-kv28-6.webp"] },
  { id: "gl80-kv60", name: "GL80 KV60", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 1.12, price: 204, fit: "1 N·m rated and 2.9 N·m peak from a Ф87 x 22.3 mm, 315 g frame, on 24 V. Kv 60, 1010 RPM rated and 1300 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "1", "OD (mm)": "87", "Weight (g)": "315", "Peak Torque (N·m)": "2.9", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "1010", "No-Load Speed (RPM)": "1300", "Rated Current (A)": "5.6", "Peak Current (A)": "16.3", "Maximum Torque Weight Ratio (N·m/kg)": "9.21", "Height (mm)": "22.3", "Kv (RPM/V)": "60", "Kt (N·m/A)": "0.178", "Ke (V/kRPM)": "17.47", "Phase to Phase Resistance (mΩ)": "450", "Phase to Phase Inductance (μH)": "270", "Inertia (g·cm²)": "650", "Mechanical Time Constant (ms)": "0.92", "Electrical Time Constant (ms)": "0.60", "Pole Pairs": "21", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl80-kv60-1.webp", "gl80-kv60-2.webp"],
    tech: [{ f: "gl80-kv60-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl80-kv60.mp4", p: "gl80-kv60.webp" } },
  { id: "gl80-kv30", name: "GL80 KV30", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 1.12, price: 204, fit: "1 N·m rated and 2.9 N·m peak from a Ф87 x 22.3 mm, 315 g frame, on 24 V. Kv 30, 450 RPM rated and 650 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "1", "OD (mm)": "87", "Weight (g)": "315", "Peak Torque (N·m)": "2.9", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "450", "No-Load Speed (RPM)": "650", "Rated Current (A)": "2.8", "Peak Current (A)": "8.2", "Maximum Torque Weight Ratio (N·m/kg)": "9.21", "Height (mm)": "22.3", "Kv (RPM/V)": "30", "Kt (N·m/A)": "0.356", "Ke (V/kRPM)": "35.27", "Phase to Phase Resistance (mΩ)": "1800", "Phase to Phase Inductance (μH)": "1100", "Inertia (g·cm²)": "650", "Mechanical Time Constant (ms)": "0.92", "Electrical Time Constant (ms)": "0.61", "Pole Pairs": "21", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl80-kv30-1.webp", "gl80-kv30-2.webp"],
    tech: [{ f: "gl80-kv30-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl80-kv30.mp4", p: "gl80-kv30.webp" } },
  { id: "gl100-kv10", name: "GL100 KV10", brand: "CubeMars", series: "GL Series", collection: "gimbal", art: "gimbal", size: 1.15, price: 306, fit: "The largest GL: 3 N·m rated and 7.7 N·m peak from a Ф106.8 x 34.2 mm, 698 g frame, on 24 V. Kv 10, 130 RPM rated and 223 RPM no-load. CubeMars lists it for gimbals and radar.",
    blurb: "CubeMars' GL series brushless DC motors are specifically designed for gimbal systems, featuring characteristics such as a large hollow structure, low cogging torque, lightweight, compact size, and low energy consumption, providing a smooth experience for your gimbal equipment.",
    specs: { "Rated Torque (N·m)": "3", "OD (mm)": "106.8", "Weight (g)": "698", "Peak Torque (N·m)": "7.7", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "130", "No-Load Speed (RPM)": "223", "Rated Current (A)": "2.9", "Peak Current (A)": "7.8", "Maximum Torque Weight Ratio (N·m/kg)": "11.03", "Height (mm)": "34.2", "Kv (RPM/V)": "10", "Kt (N·m/A)": "1.030", "Ke (V/kRPM)": "102.4", "Phase to Phase Resistance (mΩ)": "2650", "Phase to Phase Inductance (μH)": "2350", "Inertia (g·cm²)": "2310", "Mechanical Time Constant (ms)": "0.58", "Electrical Time Constant (ms)": "0.89", "Pole Pairs": "20", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Gimbal, Radar" }, images: ["gl100-kv10-1.webp", "gl100-kv10-2.webp", "gl100-kv10-3.webp"],
    tech: [{ f: "gl100-kv10-cogging.webp", t: "Cogging torque" }],
    video: { v: "gl100-kv10.mp4", p: "gl100-kv10.webp" } },
  { id: "ri20-kv600", name: "RI20 KV600", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 0.69, price: 48,
    fit: "24 mN·m rated and 72 mN·m peak from a Ф25 x 14.5 mm, 20 g frame, on 16 V. Kv 600, 7452 RPM rated and 9600 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The smallest frameless set in the catalogue — a rotor and stator with no housing, bearings or shaft, so the joint geometry is yours. An 11.6 mm bore through the middle for a shaft or a cable.",
    specs: { "OD (mm)": "25", "Weight (g)": "20", "Rated Torque (N·m)": "0.024", "Peak Torque (N·m)": "0.072", "Rated Voltage (V)": "16", "Rated Speed (RPM)": "7452", "No-Load Speed (RPM)": "9600", "Rated Current (A)": "1.47", "Motor Constant Km (N·m/√W)": "0.0115", "Peak Current (A)": "4.4", "Maximum Torque Weight Ratio (N·m/kg)": "4.85", "Height (mm)": "14.5", "Kv (RPM/V)": "600", "Kt (N·m/A)": "0.01592", "Ke (V/kRPM)": "0.0016", "Phase to Phase Resistance (mΩ)": "1.89", "Phase to Phase Inductance (μH)": "0.45", "Inertia (g·cm²)": "1.38", "Mechanical Time Constant (ms)": "1.03", "Electrical Time Constant (ms)": "0.24", "Pole Pairs": "7", "Winding Type": "-", "Phase": "-", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri20-kv600-1.webp", "ri20-kv600-2.webp", "ri20-kv600-3.webp", "ri20-kv600-4.webp", "ri20-kv600-5.webp", "ri20-kv600-6.webp", "ri20-kv600-7.webp"],
    video: { v: "ri20-kv600.mp4", p: "ri20-kv600.webp" } },
  { id: "ri30-kv260", name: "RI30 KV260", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 0.76, price: 58,
    fit: "76 mN·m rated and 230 mN·m peak from a Ф38 x 14 mm, 40 g frame, on 24 V. Kv 260, 4110 RPM rated and 6240 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "A frameless rotor and stator with a 17 mm bore, in a 14 mm stack. For a finger, a wrist or a scanning head being designed around the motor rather than the other way round.",
    specs: { "OD (mm)": "38", "Weight (g)": "40", "Rated Torque (N·m)": "0.076", "Peak Torque (N·m)": "0.23", "Rated Voltage (V)": "24", "Rated Speed (RPM)": "4110", "No-Load Speed (RPM)": "6240", "Rated Current (A)": "1.98", "Motor Constant Km (N·m/√W)": "0.0247", "Peak Current (A)": "7.72", "Maximum Torque Weight Ratio (N·m/kg)": "5.75", "Height (mm)": "14", "Kv (RPM/V)": "260", "Kt (N·m/A)": "0.03673", "Ke (V/kRPM)": "0.0038", "Phase to Phase Resistance (mΩ)": "2.2", "Phase to Phase Inductance (μH)": "1.41", "Inertia (g·cm²)": "4.23", "Mechanical Time Constant (ms)": "0.69", "Electrical Time Constant (ms)": "0.64", "Pole Pairs": "7", "Winding Type": "-", "Phase": "-", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri30-kv260-1.webp", "ri30-kv260-2.webp", "ri30-kv260-3.webp", "ri30-kv260-4.webp", "ri30-kv260-5.webp", "ri30-kv260-6.webp", "ri30-kv260-7.webp"],
    tech: [{ f: "ri30-kv260-wiring.webp", t: "Wiring and pin-out" }, { f: "ri30-kv260-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri30-kv260.mp4", p: "ri30-kv260.webp" } },
  { id: "ro40-kv140-lite", name: "RO40 KV140 Lite", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 0.84, price: 58,
    fit: "200 mN·m rated and 600 mN·m peak from a Ф46.3 x 13 mm, 60 g frame, on 24 V. Kv 141, 2450 RPM rated and 3400 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The Lite build of the RO40: the aluminium case and the hall sensors come off, leaving the rotor and stator. Cheaper and lighter where the housing and the commutation are already part of your own design.",
    specs: { "Rated Torque (N·m)": "0.2", "OD (mm)": "46.3", "Weight (g)": "60", "Peak Torque (N·m)": "0.6", "Rated Voltage (V)": "24", "Maximum Torque Weight Ratio (N·m/kg)": "10", "Rated Speed (RPM)": "2450", "No-Load Speed (RPM)": "3400", "Rated Current (A)": "2.85", "Peak Current (A)": "11.6", "Height (mm)": "13", "Kv (RPM/V)": "141", "Kt (N·m/A)": "0.068", "Ke (V/kRPM)": "7", "Phase to Phase Resistance (mΩ)": "1700", "Phase to Phase Inductance (μH)": "580", "Inertia (g·cm²)": "122.11", "Mechanical Time Constant (ms)": "2.2", "Electrical Time Constant (ms)": "0.34", "Pole Pairs": "14", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro40-kv140-lite-1.webp", "ro40-kv140-lite-2.webp", "ro40-kv140-lite-3.webp", "ro40-kv140-lite-4.webp", "ro40-kv140-lite-5.webp", "ro40-kv140-lite-6.webp", "ro40-kv140-lite-7.webp"] },
  { id: "ri50-kv100-without-hall", name: "RI50 KV100 without hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 0.91, price: 69, variantGroupName: "RI50 KV100", variantGroup: "ri50-kv100", variantAxis: "Hall sensor", variantLabel: "Without hall", fit: "580 mN·m rated and 1.67 N·m peak from a Ф54 x 27 mm, 180.8 g frame, on 24 V. Kv 100, 1090 RPM rated and 2004 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "0.58", "OD (mm)": "54", "Weight (g)": "180.8", "Peak Torque (N·m)": "1.67", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1090/1860/2600", "No-Load Speed (RPM)": "2004/3006/4008", "Rated Current (A)": "4.8", "Motor Constant Km (N·m/√W)": "0.1007", "Peak Current (A)": "14.8", "Maximum Torque Weight Ratio (N·m/kg)": "9.24", "Height (mm)": "27", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.120", "Ke (V/kRPM)": "11.41", "Phase to Phase Resistance (mΩ)": "1420", "Phase to Phase Inductance (μH)": "1500", "Inertia (g·cm²)": "22.8", "Mechanical Time Constant (ms)": "0.22", "Electrical Time Constant (ms)": "1.06", "Pole Pairs": "7", "Winding Type": "Star", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri50-kv100-1.webp", "ri50-kv100-2.webp", "ri50-kv100-3.webp", "ri50-kv100-4.webp", "ri50-kv100-5.webp"],
    tech: [{ f: "ri50-kv100-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri50-kv100.mp4", p: "ri50-kv100.webp" } },
  { id: "ri50-kv100-with-hall", name: "RI50 KV100 with hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 0.91, price: 86, variantGroupName: "RI50 KV100", variantGroup: "ri50-kv100", variantAxis: "Hall sensor", variantLabel: "With hall", fit: "580 mN·m rated and 1.67 N·m peak from a Ф54 x 27 mm, 180.8 g frame, on 24 V. Kv 100, 1090 RPM rated and 2004 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "0.58", "OD (mm)": "54", "Weight (g)": "180.8", "Peak Torque (N·m)": "1.67", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1090/1860/2600", "No-Load Speed (RPM)": "2004/3006/4008", "Rated Current (A)": "4.8", "Motor Constant Km (N·m/√W)": "0.1007", "Peak Current (A)": "14.8", "Maximum Torque Weight Ratio (N·m/kg)": "9.24", "Height (mm)": "27", "Kv (RPM/V)": "100", "Kt (N·m/A)": "0.120", "Ke (V/kRPM)": "11.41", "Phase to Phase Resistance (mΩ)": "1420", "Phase to Phase Inductance (μH)": "1500", "Inertia (g·cm²)": "22.8", "Mechanical Time Constant (ms)": "0.22", "Electrical Time Constant (ms)": "1.06", "Pole Pairs": "7", "Winding Type": "Star", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri50-kv100-1.webp", "ri50-kv100-2.webp", "ri50-kv100-3.webp", "ri50-kv100-4.webp", "ri50-kv100-5.webp"],
    tech: [{ f: "ri50-kv100-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri50-kv100.mp4", p: "ri50-kv100.webp" } },
  { id: "ro50-kv108-lite", name: "RO50 KV108 Lite", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 0.91, price: 74,
    fit: "300 mN·m rated and 900 mN·m peak from a Ф61.7 x 14.5 mm, 105 g frame, on 24 V. Kv 108, 2100 RPM rated and 2600 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The Lite build of the RO50 — rotor and stator only, no case and no hall sensors. A short, wide pancake set for a joint that has more room across than along.",
    specs: { "Rated Torque (N·m)": "0.3", "OD (mm)": "61.7", "Weight (g)": "105", "Peak Torque (N·m)": "0.9", "Rated Voltage (V)": "24", "Maximum Torque Weight Ratio (N·m/kg)": "8.57", "Rated Speed (RPM)": "2100", "No-Load Speed (RPM)": "2600", "Rated Current (A)": "3.4", "Peak Current (A)": "9.3", "Height (mm)": "14.5", "Kv (RPM/V)": "108", "Kt (N·m/A)": "0.088", "Ke (V/kRPM)": "9.2", "Phase to Phase Resistance (mΩ)": "1035", "Phase to Phase Inductance (μH)": "460", "Inertia (g·cm²)": "327.21", "Mechanical Time Constant (ms)": "2.4", "Electrical Time Constant (ms)": "0.44", "Pole Pairs": "14", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro50-kv108-lite-1.webp", "ro50-kv108-lite-2.webp", "ro50-kv108-lite-3.webp", "ro50-kv108-lite-4.webp", "ro50-kv108-lite-5.webp", "ro50-kv108-lite-6.webp", "ro50-kv108-lite-7.webp"] },
  { id: "ro60-kv115-lite", name: "RO60 KV115 Lite", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 0.98, price: 87, variantGroupName: "RO60 KV115", variantGroup: "ro60-kv115", variantAxis: "Version", variantLabel: "Lite, no hall", fit: "800 mN·m rated and 2.4 N·m peak from a Ф70.5 x 15 mm, 195 g frame, on 48 V. Kv 115, 4200 RPM rated and 5230 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The CubeMars RO series brushless DC outer rotor torque motor is introduced to meet diverse market demands, catering to applications in exoskeleton robotics, collaborative robotic arms, as well as medical and aviation fields.",
    specs: { "Rated Torque (N·m)": "0.8", "OD (mm)": "70.5", "Weight (g)": "195", "Peak Torque (N·m)": "2.4", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "4200", "No-Load Speed (RPM)": "5230", "Rated Current (A)": "8.5", "Peak Current (A)": "40", "Maximum Torque Weight Ratio (N·m/kg)": "12.3", "Height (mm)": "15", "Kv (RPM/V)": "115", "Kt (N·m/A)": "0.094", "Ke (V/kRPM)": "8.28", "Phase to Phase Resistance (mΩ)": "300", "Phase to Phase Inductance (μH)": "395", "Inertia (g·cm²)": "800", "Mechanical Time Constant (ms)": "2.86", "Electrical Time Constant (ms)": "1.32", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Hall Sensor": "No", "Temperature Sensor": "No", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro60-kv115-1.webp", "ro60-kv115-2.webp", "ro60-kv115-3.webp", "ro60-kv115-4.webp", "ro60-kv115-5.webp", "ro60-kv115-6.webp", "ro60-kv115-7.webp"],
    tech: [{ f: "ro60-kv115-cogging.webp", t: "Cogging torque" }],
    video: { v: "ro60-kv115.mp4", p: "ro60-kv115.webp" } },
  { id: "ro60-kv115-standard", name: "RO60 KV115 Standard", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 0.98, price: 96, variantGroupName: "RO60 KV115", variantGroup: "ro60-kv115", variantAxis: "Version", variantLabel: "Standard, with hall", fit: "800 mN·m rated and 2.4 N·m peak from a Ф73.8 x 23 mm, 248 g frame, on 48 V. Kv 115, 4200 RPM rated and 5230 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The CubeMars RO series brushless DC outer rotor torque motor is introduced to meet diverse market demands, catering to applications in exoskeleton robotics, collaborative robotic arms, as well as medical and aviation fields.",
    specs: { "Rated Torque (N·m)": "0.8", "OD (mm)": "73.8", "Weight (g)": "248", "Peak Torque (N·m)": "2.4", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "4200", "No-Load Speed (RPM)": "5230", "Rated Current (A)": "8.5", "Peak Current (A)": "40", "Maximum Torque Weight Ratio (N·m/kg)": "9.7", "Height (mm)": "23", "Kv (RPM/V)": "115", "Kt (N·m/A)": "0.094", "Ke (V/kRPM)": "8.28", "Phase to Phase Resistance (mΩ)": "300", "Phase to Phase Inductance (μH)": "395", "Inertia (g·cm²)": "1161", "Mechanical Time Constant (ms)": "2.86", "Electrical Time Constant (ms)": "1.32", "Pole Pairs": "14", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Hall Sensor": "Yes", "Temperature Sensor": "Yes", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro60-kv115-1.webp", "ro60-kv115-2.webp", "ro60-kv115-3.webp", "ro60-kv115-4.webp", "ro60-kv115-5.webp", "ro60-kv115-6.webp", "ro60-kv115-7.webp"],
    tech: [{ f: "ro60-kv115-cogging.webp", t: "Cogging torque" }],
    video: { v: "ro60-kv115.mp4", p: "ro60-kv115.webp" } },
  { id: "ri60-kv120-without-hall", name: "RI60 KV120 without hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 0.98, price: 111, variantGroupName: "RI60 KV120", variantGroup: "ri60-kv120", variantAxis: "Hall sensor", variantLabel: "Without hall", fit: "570 mN·m rated and 1.63 N·m peak from a Ф60 x 23 mm, 155.9 g frame, on 24 V. Kv 120, 1440 RPM rated and 2532 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "0.57", "OD (mm)": "60", "Weight (g)": "155.9", "Peak Torque (N·m)": "1.63", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1440/2320/3190", "No-Load Speed (RPM)": "2532/3798/5064", "Rated Current (A)": "5.6", "Motor Constant Km (N·m/√W)": "0.1054", "Peak Current (A)": "16.8", "Maximum Torque Weight Ratio (N·m/kg)": "10.46", "Height (mm)": "23", "Kv (RPM/V)": "120", "Kt (N·m/A)": "0.100", "Ke (V/kRPM)": "9.03", "Phase to Phase Resistance (mΩ)": "900", "Phase to Phase Inductance (μH)": "877.5", "Inertia (g·cm²)": "33.05", "Mechanical Time Constant (ms)": "0.30", "Electrical Time Constant (ms)": "0.98", "Pole Pairs": "14", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri60-kv120-1.webp", "ri60-kv120-2.webp", "ri60-kv120-3.webp", "ri60-kv120-4.webp", "ri60-kv120-5.webp"],
    video: { v: "ri60-kv120.mp4", p: "ri60-kv120.webp" } },
  { id: "ri60-kv120-with-hall", name: "RI60 KV120 with hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 0.98, price: 128, variantGroupName: "RI60 KV120", variantGroup: "ri60-kv120", variantAxis: "Hall sensor", variantLabel: "With hall", fit: "570 mN·m rated and 1.63 N·m peak from a Ф60 x 23 mm, 155.9 g frame, on 24 V. Kv 120, 1440 RPM rated and 2532 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "0.57", "OD (mm)": "60", "Weight (g)": "155.9", "Peak Torque (N·m)": "1.63", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1440/2320/3190", "No-Load Speed (RPM)": "2532/3798/5064", "Rated Current (A)": "5.6", "Motor Constant Km (N·m/√W)": "0.1054", "Peak Current (A)": "16.8", "Maximum Torque Weight Ratio (N·m/kg)": "10.46", "Height (mm)": "23", "Kv (RPM/V)": "120", "Kt (N·m/A)": "0.100", "Ke (V/kRPM)": "9.03", "Phase to Phase Resistance (mΩ)": "900", "Phase to Phase Inductance (μH)": "877.5", "Inertia (g·cm²)": "33.05", "Mechanical Time Constant (ms)": "0.30", "Electrical Time Constant (ms)": "0.98", "Pole Pairs": "14", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri60-kv120-1.webp", "ri60-kv120-2.webp", "ri60-kv120-3.webp", "ri60-kv120-4.webp", "ri60-kv120-5.webp"],
    video: { v: "ri60-kv120.mp4", p: "ri60-kv120.webp" } },
  { id: "ro80-kv105-lite", name: "RO80 KV105 Lite", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 1.12, price: 117, variantGroupName: "RO80 KV105", variantGroup: "ro80-kv105", variantAxis: "Version", variantLabel: "Lite, no hall", fit: "1.3 N·m rated and 4.5 N·m peak from a Ф88.6 x 17.7 mm, 265 g frame, on 48 V. Kv 105, 4000 RPM rated and 4800 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The CubeMars RO series brushless DC outer rotor torque motor is introduced to meet diverse market demands, catering to applications in exoskeleton robotics, collaborative robotic arms, as well as medical and aviation fields.",
    specs: { "Rated Torque (N·m)": "1.3", "OD (mm)": "88.6", "Weight (g)": "265", "Peak Torque (N·m)": "4.5", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "4000", "No-Load Speed (RPM)": "4800", "Rated Current (A)": "15", "Peak Current (A)": "55", "Maximum Torque Weight Ratio (N·m/kg)": "15.1", "Height (mm)": "17.7", "Kv (RPM/V)": "105", "Kt (N·m/A)": "0.087", "Ke (V/kRPM)": "9.07", "Phase to Phase Resistance (mΩ)": "120", "Phase to Phase Inductance (μH)": "103", "Inertia (g·cm²)": "1600", "Mechanical Time Constant (ms)": "2.95", "Electrical Time Constant (ms)": "0.86", "Pole Pairs": "21", "Winding Type": "Delta", "Operation Ambient Temperature": "-20℃~50℃", "Hall Sensor": "No", "Temperature Sensor": "No", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro80-kv105-1.webp", "ro80-kv105-2.webp", "ro80-kv105-3.webp", "ro80-kv105-4.webp", "ro80-kv105-5.webp", "ro80-kv105-6.webp", "ro80-kv105-7.webp"],
    tech: [{ f: "ro80-kv105-cogging.webp", t: "Cogging torque" }],
    video: { v: "ro80-kv105.mp4", p: "ro80-kv105.webp" } },
  { id: "ro80-kv105-standard", name: "RO80 KV105 Standard", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 1.12, price: 129, variantGroupName: "RO80 KV105", variantGroup: "ro80-kv105", variantAxis: "Version", variantLabel: "Standard, with hall", fit: "1.3 N·m rated and 4.5 N·m peak from a Ф92.6 x 26.4 mm, 352 g frame, on 48 V. Kv 105, 4000 RPM rated and 4800 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The CubeMars RO series brushless DC outer rotor torque motor is introduced to meet diverse market demands, catering to applications in exoskeleton robotics, collaborative robotic arms, as well as medical and aviation fields.",
    specs: { "Rated Torque (N·m)": "1.3", "OD (mm)": "92.6", "Weight (g)": "352", "Peak Torque (N·m)": "4.5", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "4000", "No-Load Speed (RPM)": "4800", "Rated Current (A)": "15", "Peak Current (A)": "55", "Maximum Torque Weight Ratio (N·m/kg)": "11.4", "Height (mm)": "26.4", "Kv (RPM/V)": "105", "Kt (N·m/A)": "0.087", "Ke (V/kRPM)": "9.07", "Phase to Phase Resistance (mΩ)": "120", "Phase to Phase Inductance (μH)": "103", "Inertia (g·cm²)": "2612", "Mechanical Time Constant (ms)": "2.95", "Electrical Time Constant (ms)": "0.86", "Pole Pairs": "21", "Winding Type": "Delta", "Operation Ambient Temperature": "-20℃~50℃", "Hall Sensor": "Yes", "Temperature Sensor": "Yes", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro80-kv105-1.webp", "ro80-kv105-2.webp", "ro80-kv105-3.webp", "ro80-kv105-4.webp", "ro80-kv105-5.webp", "ro80-kv105-6.webp", "ro80-kv105-7.webp"],
    tech: [{ f: "ro80-kv105-cogging.webp", t: "Cogging torque" }],
    video: { v: "ro80-kv105.mp4", p: "ro80-kv105.webp" } },
  { id: "ri70-kv95-without-hall", name: "RI70 KV95 without hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.05, price: 139, variantGroupName: "RI70 KV95", variantGroup: "ri70-kv95", variantAxis: "Hall sensor", variantLabel: "Without hall", fit: "940 mN·m rated and 2.68 N·m peak from a Ф76 x 24 mm, 270.4 g frame, on 24 V. Kv 95, 1270 RPM rated and 1956 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "0.94", "OD (mm)": "76", "Weight (g)": "270.4", "Peak Torque (N·m)": "2.68", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1270/1990/2710", "No-Load Speed (RPM)": "1956/2934/3912", "Rated Current (A)": "7.1", "Motor Constant Km (N·m/√W)": "0.2011", "Peak Current (A)": "21", "Maximum Torque Weight Ratio (N·m/kg)": "9.91", "Height (mm)": "24", "Kv (RPM/V)": "95", "Kt (N·m/A)": "0.130", "Ke (V/kRPM)": "11.69", "Phase to Phase Resistance (mΩ)": "418", "Phase to Phase Inductance (μH)": "622.7", "Inertia (g·cm²)": "92.15", "Mechanical Time Constant (ms)": "0.23", "Electrical Time Constant (ms)": "1.49", "Pole Pairs": "14", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri70-kv95-1.webp", "ri70-kv95-2.webp", "ri70-kv95-3.webp", "ri70-kv95-4.webp", "ri70-kv95-5.webp"],
    tech: [{ f: "ri70-kv95-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri70-kv95.mp4", p: "ri70-kv95.webp" } },
  { id: "ri70-kv95-with-hall", name: "RI70 KV95 with hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.05, price: 156, variantGroupName: "RI70 KV95", variantGroup: "ri70-kv95", variantAxis: "Hall sensor", variantLabel: "With hall", fit: "940 mN·m rated and 2.68 N·m peak from a Ф76 x 24 mm, 270.4 g frame, on 24 V. Kv 95, 1270 RPM rated and 1956 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "0.94", "OD (mm)": "76", "Weight (g)": "270.4", "Peak Torque (N·m)": "2.68", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1270/1990/2710", "No-Load Speed (RPM)": "1956/2934/3912", "Rated Current (A)": "7.1", "Motor Constant Km (N·m/√W)": "0.2011", "Peak Current (A)": "21", "Maximum Torque Weight Ratio (N·m/kg)": "9.91", "Height (mm)": "24", "Kv (RPM/V)": "95", "Kt (N·m/A)": "0.130", "Ke (V/kRPM)": "11.69", "Phase to Phase Resistance (mΩ)": "418", "Phase to Phase Inductance (μH)": "622.7", "Inertia (g·cm²)": "92.15", "Mechanical Time Constant (ms)": "0.23", "Electrical Time Constant (ms)": "1.49", "Pole Pairs": "14", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri70-kv95-1.webp", "ri70-kv95-2.webp", "ri70-kv95-3.webp", "ri70-kv95-4.webp", "ri70-kv95-5.webp"],
    tech: [{ f: "ri70-kv95-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri70-kv95.mp4", p: "ri70-kv95.webp" } },
  { id: "ri80-v2-0-kv75-without-hall", name: "RI80 V2.0 KV75 without hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.12, price: 149, variantGroupName: "RI80 V2.0 KV75", variantGroup: "ri80-v2-0-kv75", variantAxis: "Hall sensor", variantLabel: "Without hall", fit: "1.45 N·m rated and 4.1 N·m peak from a Ф85 x 27 mm, 411 g frame, on 24 V. Kv 75, 1135 RPM rated and 1480 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "1.45", "OD (mm)": "85", "Weight (g)": "411", "Peak Torque (N·m)": "4.1", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1135/1785/2430", "No-Load Speed (RPM)": "1480/2220/2960", "Rated Current (A)": "9.4", "Motor Constant Km (N·m/√W)": "0.2698", "Peak Current (A)": "27.6", "Maximum Torque Weight Ratio (N·m/kg)": "9.3", "Height (mm)": "27", "Kv (RPM/V)": "75", "Kt (N·m/A)": "0.155", "Ke (V/kRPM)": "15.5", "Phase to Phase Resistance (mΩ)": "330", "Phase to Phase Inductance (μH)": "510", "Inertia (g·cm²)": "212.49", "Mechanical Time Constant (ms)": "0.29", "Electrical Time Constant (ms)": "1.55", "Pole Pairs": "8", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri80-v2-0-kv75-1.webp", "ri80-v2-0-kv75-2.webp", "ri80-v2-0-kv75-3.webp", "ri80-v2-0-kv75-4.webp", "ri80-v2-0-kv75-5.webp", "ri80-v2-0-kv75-6.webp", "ri80-v2-0-kv75-7.webp", "ri80-v2-0-kv75-8.webp"],
    tech: [{ f: "ri80-v2-0-kv75-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri80-v2-0-kv75.mp4", p: "ri80-v2-0-kv75.webp" } },
  { id: "ri80-v2-0-kv75-with-hall", name: "RI80 V2.0 KV75 with hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.12, price: 166, variantGroupName: "RI80 V2.0 KV75", variantGroup: "ri80-v2-0-kv75", variantAxis: "Hall sensor", variantLabel: "With hall", fit: "1.45 N·m rated and 4.1 N·m peak from a Ф85 x 27 mm, 411 g frame, on 24 V. Kv 75, 1135 RPM rated and 1480 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "1.45", "OD (mm)": "85", "Weight (g)": "411", "Peak Torque (N·m)": "4.1", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1135/1785/2430", "No-Load Speed (RPM)": "1480/2220/2960", "Rated Current (A)": "9.4", "Motor Constant Km (N·m/√W)": "0.2698", "Peak Current (A)": "27.6", "Maximum Torque Weight Ratio (N·m/kg)": "9.3", "Height (mm)": "27", "Kv (RPM/V)": "75", "Kt (N·m/A)": "0.155", "Ke (V/kRPM)": "15.5", "Phase to Phase Resistance (mΩ)": "330", "Phase to Phase Inductance (μH)": "510", "Inertia (g·cm²)": "212.49", "Mechanical Time Constant (ms)": "0.29", "Electrical Time Constant (ms)": "1.55", "Pole Pairs": "8", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri80-v2-0-kv75-1.webp", "ri80-v2-0-kv75-2.webp", "ri80-v2-0-kv75-3.webp", "ri80-v2-0-kv75-4.webp", "ri80-v2-0-kv75-5.webp", "ri80-v2-0-kv75-6.webp", "ri80-v2-0-kv75-7.webp", "ri80-v2-0-kv75-8.webp"],
    tech: [{ f: "ri80-v2-0-kv75-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri80-v2-0-kv75.mp4", p: "ri80-v2-0-kv75.webp" } },
  { id: "ri75-ph-kv70", name: "RI75-PH KV70 welded leads", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.09, price: 156, variantGroupName: "RI75-PH KV70", variantGroup: "ri75-ph", variantAxis: "Sensor leads", variantLabel: "Welded · bare pads · 34 mm", fit: "1.2 N·m rated and 3.8 N·m peak from a Ф70 x 34 mm, 348 g frame, on 48 V. 2365 RPM rated and 3360 RPM no-load.",
    blurb: "CubeMars introduces the RI-PH series frameless inner-rotor motors, as a brushless DC motor, it's an ideal choice for industrial automation and robotics technology.",
    specs: { "Lead Termination": "Welded", "Rated Torque (N·m)": "1.2", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "2365", "No-Load Speed (RPM)": "3360", "Rated Current (A)": "7.28", "Phase to Phase Resistance (mΩ)": "495", "Phase to Phase Inductance (μH)": "673", "OD (mm)": "70", "Weight (g)": "348", "Peak Torque (N·m)": "3.8", "Peak Current (A)": "24.2 (Ref)", "Height (mm)": "34", "Inertia (g·cm²)": "416", "Electrical Time Constant (ms)": "0.0013", "Pole Pairs": "14" }, images: ["ri75-ph-kv70-6.webp", "ri75-ph-kv70-1.webp", "ri75-ph-kv70-2.webp", "ri75-ph-kv70-3.webp", "ri75-ph-kv70-4.webp", "ri75-ph-kv70-5.webp"],
    tech: [{ f: "ri75-ph-kv70-drawing.webp", t: "Dimensioned drawing 1" }, { f: "ri75-ph-kv70-drawing-2.webp", t: "Dimensioned drawing 2" }, { f: "ri75-ph-kv70-wiring.webp", t: "Wiring and pin-out" }, { f: "ri75-ph-kv70-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri75-ph-kv70.mp4", p: "ri75-ph-kv70.webp" } },
  { id: "ri75-ph-kv70-with-connector", name: "RI75-PH KV70 with connector", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.09, price: 156, variantGroupName: "RI75-PH KV70", variantGroup: "ri75-ph", variantAxis: "Sensor leads", variantLabel: "Connector · harness fitted · 36.2 mm", fit: "1.2 N·m rated and 3.8 N·m peak from a Ф70 x 36.2 mm, 348 g frame, on 48 V. 2365 RPM rated and 3360 RPM no-load.",
    blurb: "CubeMars introduces the RI-PH series frameless inner-rotor motors, as a brushless DC motor, it's an ideal choice for industrial automation and robotics technology.",
    specs: { "Lead Termination": "Connector", "Rated Torque (N·m)": "1.2", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "2365", "No-Load Speed (RPM)": "3360", "Rated Current (A)": "7.28", "Phase to Phase Resistance (mΩ)": "495", "Phase to Phase Inductance (μH)": "673", "OD (mm)": "70", "Weight (g)": "348", "Peak Torque (N·m)": "3.8", "Peak Current (A)": "24.2 (Ref)", "Height (mm)": "36.2", "Inertia (g·cm²)": "416", "Electrical Time Constant (ms)": "0.0013", "Pole Pairs": "14" }, images: ["ri75-ph-kv70-6.webp", "ri75-ph-kv70-1.webp", "ri75-ph-kv70-2.webp", "ri75-ph-kv70-3.webp", "ri75-ph-kv70-4.webp", "ri75-ph-kv70-5.webp"],
    tech: [{ f: "ri75-ph-kv70-drawing.webp", t: "Dimensioned drawing 1" }, { f: "ri75-ph-kv70-drawing-2.webp", t: "Dimensioned drawing 2" }, { f: "ri75-ph-kv70-wiring.webp", t: "Wiring and pin-out" }, { f: "ri75-ph-kv70-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri75-ph-kv70.mp4", p: "ri75-ph-kv70.webp" } },
  { id: "ri85-ph-kv85", name: "RI85-PH KV85 welded leads", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.15, price: 166, variantGroupName: "RI85-PH KV85", variantGroup: "ri85-ph", variantAxis: "Sensor leads", variantLabel: "Welded · bare pads · 31.5 mm", variantFigure: "ri85-connector-vs-welded.webp", fit: "2 N·m rated and 5 N·m peak from a Ф85 x 31.5 mm, 411 g frame, on 48 V. 3042 RPM rated and 4080 RPM no-load.",
    blurb: "CubeMars introduces the RI-PH series frameless inner-rotor motors, as a brushless DC motor, it's an ideal choice for industrial automation and robotics technology.",
    specs: { "Lead Termination": "Welded", "Rated Torque (N·m)": "2", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "3042", "No-Load Speed (RPM)": "4080", "Rated Current (A)": "16", "Phase to Phase Resistance (mΩ)": "138.5", "Phase to Phase Inductance (μH)": "239.4", "OD (mm)": "85", "Weight (g)": "411", "Peak Torque (N·m)": "5", "Peak Current (A)": "44 (Ref)", "Height (mm)": "31.5", "Inertia (g·cm²)": "652", "Electrical Time Constant (ms)": "0.0017", "Pole Pairs": "14" }, images: ["ri85-ph-kv85-6.webp", "ri85-ph-kv85-1.webp", "ri85-ph-kv85-2.webp", "ri85-ph-kv85-3.webp", "ri85-ph-kv85-4.webp", "ri85-ph-kv85-5.webp"],
    tech: [{ f: "ri85-ph-kv85-drawing.webp", t: "Dimensioned drawing 1" }, { f: "ri85-ph-kv85-drawing-2.webp", t: "Dimensioned drawing 2" }, { f: "ri85-ph-kv85-wiring.webp", t: "Wiring and pin-out" }, { f: "ri85-ph-kv85-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri85-ph-kv85.mp4", p: "ri85-ph-kv85.webp" } },
  { id: "ri85-ph-kv85-with-connector", name: "RI85-PH KV85 with connector", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.15, price: 166, variantGroupName: "RI85-PH KV85", variantGroup: "ri85-ph", variantAxis: "Sensor leads", variantLabel: "Connector · 200 mm harness · 32 mm", variantFigure: "ri85-connector-vs-welded.webp", fit: "2 N·m rated and 5 N·m peak from a Ф85 x 32 mm, 411 g frame, on 48 V. 3042 RPM rated and 4080 RPM no-load.",
    blurb: "CubeMars introduces the RI-PH series frameless inner-rotor motors, as a brushless DC motor, it's an ideal choice for industrial automation and robotics technology.",
    specs: { "Lead Termination": "Connector", "Sensor Harness Connector": "CJT A1251H-7P, 1.25 mm pitch, 7-pin", "Sensor Harness Length (mm)": "200 ±10", "Sensor Pinout": "1 L2, 2 L1, 3 Hc, 4 Hb, 5 Ha, 6 GND, 7 VCC", "Sensor Wire Colours": "VCC red, GND black, Ha blue, Hb green, Hc yellow, L1 and L2 white", "Rated Torque (N·m)": "2", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "3042", "No-Load Speed (RPM)": "4080", "Rated Current (A)": "16", "Phase to Phase Resistance (mΩ)": "138.5", "Phase to Phase Inductance (μH)": "239.4", "OD (mm)": "85", "Weight (g)": "411", "Peak Torque (N·m)": "5", "Peak Current (A)": "44 (Ref)", "Height (mm)": "32", "Inertia (g·cm²)": "652", "Electrical Time Constant (ms)": "0.0017", "Pole Pairs": "14" }, images: ["ri85-ph-kv85-6.webp", "ri85-ph-kv85-1.webp", "ri85-ph-kv85-2.webp", "ri85-ph-kv85-3.webp", "ri85-ph-kv85-4.webp", "ri85-ph-kv85-5.webp"],
    tech: [{ f: "ri85-ph-kv85-drawing.webp", t: "Dimensioned drawing 1" }, { f: "ri85-ph-kv85-drawing-2.webp", t: "Dimensioned drawing 2" }, { f: "ri85-ph-kv85-wiring.webp", t: "Wiring and pin-out" }, { f: "ri85-ph-kv85-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri85-ph-kv85.mp4", p: "ri85-ph-kv85.webp" } },
  { id: "ri100-kv105-without-hall", name: "RI100 KV105 without hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.15, price: 167, variantGroupName: "RI100 KV105", variantGroup: "ri100-kv105", variantAxis: "Hall sensor", variantLabel: "Without hall", fit: "1.76 N·m rated and 4.95 N·m peak from a Ф104 x 26 mm, 500 g frame, on 24 V. Kv 105, 1370 RPM rated and 2184 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "1.76", "OD (mm)": "104", "Weight (g)": "500", "Peak Torque (N·m)": "4.95", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1370/2100/2825", "No-Load Speed (RPM)": "2184/3276/4368", "Rated Current (A)": "13.6", "Motor Constant Km (N·m/√W)": "0.3634", "Peak Current (A)": "38.6", "Maximum Torque Weight Ratio (N·m/kg)": "9.9", "Height (mm)": "26", "Kv (RPM/V)": "105", "Kt (N·m/A)": "0.129", "Ke (V/kRPM)": "10.47", "Phase to Phase Resistance (mΩ)": "126", "Phase to Phase Inductance (μH)": "366.7", "Inertia (g·cm²)": "215.5", "Mechanical Time Constant (ms)": "0.16", "Electrical Time Constant (ms)": "2.91", "Pole Pairs": "14", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri100-kv105-1.webp", "ri100-kv105-2.webp", "ri100-kv105-3.webp", "ri100-kv105-4.webp", "ri100-kv105-5.webp"],
    tech: [{ f: "ri100-kv105-cogging.webp", t: "Cogging torque" }] },
  { id: "ri100-kv105-with-hall", name: "RI100 KV105 with hall sensor", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.15, price: 184, variantGroupName: "RI100 KV105", variantGroup: "ri100-kv105", variantAxis: "Hall sensor", variantLabel: "With hall", fit: "1.76 N·m rated and 4.95 N·m peak from a Ф104 x 26 mm, 500 g frame, on 24 V. Kv 105, 1370 RPM rated and 2184 RPM no-load. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "CubeMars has introduced the RI series frameless inrunner motor, an ideal choice for high-precision joint motors and brushless DC motors in the fields of industrial automation and robotics technology.",
    specs: { "Rated Torque (N·m)": "1.76", "OD (mm)": "104", "Weight (g)": "500", "Peak Torque (N·m)": "4.95", "Rated Voltage (V)": "24/36/48", "Rated Speed (RPM)": "1370/2100/2825", "No-Load Speed (RPM)": "2184/3276/4368", "Rated Current (A)": "13.6", "Motor Constant Km (N·m/√W)": "0.3634", "Peak Current (A)": "38.6", "Maximum Torque Weight Ratio (N·m/kg)": "9.9", "Height (mm)": "26", "Kv (RPM/V)": "105", "Kt (N·m/A)": "0.129", "Ke (V/kRPM)": "10.47", "Phase to Phase Resistance (mΩ)": "126", "Phase to Phase Inductance (μH)": "366.7", "Inertia (g·cm²)": "215.5", "Mechanical Time Constant (ms)": "0.16", "Electrical Time Constant (ms)": "2.91", "Pole Pairs": "14", "Winding Type": "Delta", "Phase": "3", "Operation Ambient Temperature": "-20℃~50℃", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ri100-kv105-1.webp", "ri100-kv105-2.webp", "ri100-kv105-3.webp", "ri100-kv105-4.webp", "ri100-kv105-5.webp"],
    tech: [{ f: "ri100-kv105-cogging.webp", t: "Cogging torque" }] },
  { id: "ro100-kv55-lite", name: "RO100 KV55 Lite", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 1.15, price: 176, variantGroupName: "RO100 KV55", variantGroup: "ro100-kv55", variantAxis: "Version", variantLabel: "Lite, no hall", fit: "The largest RO: 4 N·m rated and 12 N·m peak from a Ф108.3 x 28 mm, 525 g frame, on 48 V. Kv 55. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The CubeMars RO series brushless DC outer rotor torque motor is introduced to meet diverse market demands, catering to applications in exoskeleton robotics, collaborative robotic arms, as well as medical and aviation fields.",
    specs: { "Rated Torque (N·m)": "4", "OD (mm)": "108.3", "Weight (g)": "525", "Peak Torque (N·m)": "12", "Rated Voltage (V)": "48", "Maximum Torque Weight Ratio (N·m/kg)": "22.9", "Height (mm)": "28", "Kv (RPM/V)": "55", "Inertia (g·cm²)": "5290", "Mechanical Time Constant (ms)": "1.73", "Electrical Time Constant (ms)": "0.96", "Pole Pairs": "21", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Hall Sensor": "No", "Temperature Sensor": "No", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro100-kv55-1.webp", "ro100-kv55-2.webp", "ro100-kv55-3.webp", "ro100-kv55-4.webp", "ro100-kv55-5.webp", "ro100-kv55-6.webp", "ro100-kv55-7.webp", "ro100-kv55-8.webp", "ro100-kv55-9.webp"],
    tech: [{ f: "ro100-kv55-cogging.webp", t: "Cogging torque" }],
    video: { v: "ro100-kv55.mp4", p: "ro100-kv55.webp" } },
  { id: "ro100-kv55-standard", name: "RO100 KV55 Standard", brand: "CubeMars", series: "RO Series", collection: "frameless", art: "frameless", size: 1.15, price: 193, variantGroupName: "RO100 KV55", variantGroup: "ro100-kv55", variantAxis: "Version", variantLabel: "Standard, with hall", fit: "The largest RO: 4 N·m rated and 12 N·m peak from a Ф113.5 x 36.2 mm, 710 g frame, on 48 V. Kv 55. CubeMars lists it for cobot arms and exoskeletons.",
    blurb: "The CubeMars RO series brushless DC outer rotor torque motor is introduced to meet diverse market demands, catering to applications in exoskeleton robotics, collaborative robotic arms, as well as medical and aviation fields.",
    specs: { "Rated Torque (N·m)": "4", "OD (mm)": "113.5", "Weight (g)": "710", "Peak Torque (N·m)": "12", "Rated Voltage (V)": "48", "Maximum Torque Weight Ratio (N·m/kg)": "16.9", "Height (mm)": "36.2", "Kv (RPM/V)": "55", "Inertia (g·cm²)": "8700", "Mechanical Time Constant (ms)": "1.73", "Electrical Time Constant (ms)": "0.96", "Pole Pairs": "21", "Winding Type": "Star", "Operation Ambient Temperature": "-20℃~50℃", "Hall Sensor": "Yes", "Temperature Sensor": "Yes", "Driving Way": "FOC", "Application": "Cobot Arm, Exoskeleton" }, images: ["ro100-kv55-1.webp", "ro100-kv55-2.webp", "ro100-kv55-3.webp", "ro100-kv55-4.webp", "ro100-kv55-5.webp", "ro100-kv55-6.webp", "ro100-kv55-7.webp", "ro100-kv55-8.webp", "ro100-kv55-9.webp"],
    tech: [{ f: "ro100-kv55-cogging.webp", t: "Cogging torque" }],
    video: { v: "ro100-kv55.mp4", p: "ro100-kv55.webp" } },
  { id: "ri115-ph-kv40", name: "RI115-PH KV40 welded leads", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.15, price: 224, variantGroupName: "RI115-PH KV40", variantGroup: "ri115-ph", variantAxis: "Sensor leads", variantLabel: "Welded · bare pads · 41 mm", fit: "The largest RI: 5.5 N·m rated and 16 N·m peak from a Ф115 x 41 mm, 1108 g frame, on 48 V. 1430 RPM rated and 1920 RPM no-load.",
    blurb: "CubeMars introduces the RI-PH series frameless inner-rotor motors, as a brushless DC motor, it's an ideal choice for industrial automation and robotics technology.",
    specs: { "Lead Termination": "Welded", "Rated Torque (N·m)": "5.5", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "1430", "No-Load Speed (RPM)": "1920", "Rated Current (A)": "20", "Phase to Phase Resistance (mΩ)": "134", "Phase to Phase Inductance (μH)": "245", "OD (mm)": "115", "Weight (g)": "1108", "Peak Torque (N·m)": "16", "Peak Current (A)": "52 (Ref)", "Height (mm)": "41", "Inertia (g·cm²)": "3461", "Electrical Time Constant (ms)": "0.0018", "Pole Pairs": "20" }, images: ["ri115-ph-kv40-6.webp", "ri115-ph-kv40-1.webp", "ri115-ph-kv40-2.webp", "ri115-ph-kv40-3.webp", "ri115-ph-kv40-4.webp", "ri115-ph-kv40-5.webp"],
    tech: [{ f: "ri115-ph-kv40-drawing.webp", t: "Dimensioned drawing 1" }, { f: "ri115-ph-kv40-drawing-2.webp", t: "Dimensioned drawing 2" }, { f: "ri115-ph-kv40-wiring.webp", t: "Wiring and pin-out" }, { f: "ri115-ph-kv40-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri115-ph-kv40.mp4", p: "ri115-ph-kv40.webp" } },
  { id: "ri115-ph-kv40-with-connector", name: "RI115-PH KV40 with connector", brand: "CubeMars", series: "RI Series", collection: "frameless", art: "frameless", size: 1.15, price: 224, variantGroupName: "RI115-PH KV40", variantGroup: "ri115-ph", variantAxis: "Sensor leads", variantLabel: "Connector · harness fitted · 42 mm", fit: "The largest RI: 5.5 N·m rated and 16 N·m peak from a Ф115 x 42 mm, 1108 g frame, on 48 V. 1430 RPM rated and 1920 RPM no-load.",
    blurb: "CubeMars introduces the RI-PH series frameless inner-rotor motors, as a brushless DC motor, it's an ideal choice for industrial automation and robotics technology.",
    specs: { "Lead Termination": "Connector", "Rated Torque (N·m)": "5.5", "Rated Voltage (V)": "48", "Rated Speed (RPM)": "1430", "No-Load Speed (RPM)": "1920", "Rated Current (A)": "20", "Phase to Phase Resistance (mΩ)": "134", "Phase to Phase Inductance (μH)": "245", "OD (mm)": "115", "Weight (g)": "1108", "Peak Torque (N·m)": "16", "Peak Current (A)": "52 (Ref)", "Height (mm)": "42", "Inertia (g·cm²)": "3461", "Electrical Time Constant (ms)": "0.0018", "Pole Pairs": "20" }, images: ["ri115-ph-kv40-6.webp", "ri115-ph-kv40-1.webp", "ri115-ph-kv40-2.webp", "ri115-ph-kv40-3.webp", "ri115-ph-kv40-4.webp", "ri115-ph-kv40-5.webp"],
    tech: [{ f: "ri115-ph-kv40-drawing.webp", t: "Dimensioned drawing 1" }, { f: "ri115-ph-kv40-drawing-2.webp", t: "Dimensioned drawing 2" }, { f: "ri115-ph-kv40-wiring.webp", t: "Wiring and pin-out" }, { f: "ri115-ph-kv40-cogging.webp", t: "Cogging torque" }],
    video: { v: "ri115-ph-kv40.mp4", p: "ri115-ph-kv40.webp" } },
  { id: "rubik-link-v3-0", name: "RUBIK LINK V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 25,
    blurb: "USB-to-serial module for the AK V3.0 modules. With CubeMars TOOL V3.0 it handles encoder calibration, CAN ID assignment, PID settings and calibration of the position, torque and speed loops.",
    specs: { "Works with": "AK V3.0 series", "Communication": "USB to serial", "Software": "CubeMars TOOL V3.0", "Functions": "Encoder calibration, CAN ID, PID, position/torque/speed loop calibration" }, images: ["rubik-link-v3-0-1.webp", "rubik-link-v3-0-2.webp", "rubik-link-v3-0-3.webp", "rubik-link-v3-0-4.webp", "rubik-link-v3-0-5.webp", "rubik-link-v3-0-6.webp"] },
  { id: "s-link-v1-0", name: "S-LINK V1.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 45,
    blurb: "Serial, CAN and USB link between a computer and the GL II series modules. Records the module's real-time status and runs encoder calibration and tuning from the CubeMars upper-computer software.",
    specs: { "Works with": "GL II series", "Communication": "Serial, CAN, USB", "Voltage (V)": "5", "Dimensions (mm)": "39.2 × 29.2 × 10", "Weight (g)": "16", "In the box": "5-pin connection cable ×1, USB to Micro-USB cable ×1" }, images: ["s-link-v1-0-1.webp", "s-link-v1-0-2.webp", "s-link-v1-0-3.webp", "s-link-v1-0-4.webp", "s-link-v1-0-5.webp"] },
  { id: "rubik-link-v2-0", name: "RUBIK LINK V2.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 45,
    blurb: "Configuration link for the earlier AK modules, in a machined aluminium case. CubeMars publish no specification for this one — ask us and we will get it from the factory.",
    specs: { "Certification": "FCC, CE, RoHS" }, images: ["rubik-link-v2-0-1.webp", "rubik-link-v2-0-2.webp", "rubik-link-v2-0-3.webp"] },
  { id: "driver-board-for-ak-series", name: "Driver board for AK40-10", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 67, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK40-10", fit: "Fits the AK40-10 KV170. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK40-10 KV170, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK40-10 KV170", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak40-10-v30", name: "Driver board for AK40-10 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 74, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK40-10 V3.0", fit: "Fits the AK40-10 V3.0 KV170. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK40-10 V3.0 KV170, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK40-10 V3.0 KV170", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak45-10", name: "Driver board for AK45-10", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 67, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK45-10", fit: "Fits the AK45-10 KV75. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK45-10 KV75, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK45-10 KV75", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak45-10-v30", name: "Driver board for AK45-10 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 74, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK45-10 V3.0", fit: "Fits the AK45-10 V3.0 KV75. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK45-10 V3.0 KV75, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK45-10 V3.0 KV75", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak45-36", name: "Driver board for AK45-36", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 67, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK45-36", fit: "Fits the AK45-36 KV80. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK45-36 KV80, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK45-36 KV80", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak45-36-v30", name: "Driver board for AK45-36 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 74, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK45-36 V3.0", fit: "Fits the AK45-36 V3.0 KV80. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK45-36 V3.0 KV80, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK45-36 V3.0 KV80", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak60-6-v11", name: "Driver board for AK60-6 V1.1", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 89, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK60-6 V1.1", fit: "Fits the AK60-6 V1.1 KV140. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK60-6 V1.1 KV140, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK60-6 V1.1 KV140", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak60-6-v30", name: "Driver board for AK60-6 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 89, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK60-6 V3.0", fit: "Fits the AK60-6 V3.0 KV80. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK60-6 V3.0 KV80, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK60-6 V3.0 KV80", "Interface": "CAN and UART", "Motor rated voltage (V)": "24/48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak70-9-v30", name: "Driver board for AK70-9 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK70-9 V3.0", fit: "Fits the AK70-9 V3.0 KV60. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AK70-9 V3.0 KV60, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK70-9 V3.0 KV60", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak70-10", name: "Driver board for AK70-10", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK70-10", fit: "Fits the AK70-10 KV100. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK70-10 KV100, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK70-10 KV100", "Interface": "CAN and UART", "Motor rated voltage (V)": "24/48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak80-8", name: "Driver board for AK80-8", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK80-8", fit: "Fits the AK80-8 KV60. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AK80-8 KV60, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK80-8 KV60", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak80-9-v30", name: "Driver board for AK80-9 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK80-9 V3.0", fit: "Fits the AK80-9 V3.0 KV100. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AK80-9 V3.0 KV100, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK80-9 V3.0 KV100", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak80-64", name: "Driver board for AK80-64", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK80-64", fit: "Fits the AK80-64 KV80. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK80-64 KV80, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK80-64 KV80", "Interface": "CAN and UART", "Motor rated voltage (V)": "24/48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak10-9-v20", name: "Driver board for AK10-9 V2.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK10-9 V2.0", fit: "Fits the AK10-9 V2.0 KV60. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AK10-9 V2.0 KV60, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK10-9 V2.0 KV60", "Interface": "CAN and UART", "Motor rated voltage (V)": "24/48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-ak-series-ak10-9-v30", name: "Driver board for AK10-9 V3.0", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AK Series", variantGroup: "driver-board-for-ak-series", variantAxis: "Fits", variantLabel: "AK10-9 V3.0", fit: "Fits the AK10-9 V3.0 KV60. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AK10-9 V3.0 KV60, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AK10-9 V3.0 KV60", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-ak.webp", "driver-board-ak-2.webp", "driver-board-ak-3.webp", "driver-board-ak-4.webp", "driver-board-ak-5.webp"] },
  { id: "driver-board-for-aka-series", name: "Driver board for AKA60-6", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 89, variantGroupName: "Driver board for AKA Series", variantGroup: "driver-board-for-aka-series", variantAxis: "Fits", variantLabel: "AKA60-6", fit: "Fits the AKA60-6 KV80. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AKA60-6 KV80, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKA60-6 KV80", "Interface": "CAN and UART", "Motor rated voltage (V)": "24/48" }, images: ["driver-board-aka.webp", "driver-board-aka-2.webp", "driver-board-aka-3.webp", "driver-board-aka-4.webp", "driver-board-aka-5.webp"] },
  { id: "driver-board-for-aka-series-aka10-9", name: "Driver board for AKA10-9", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AKA Series", variantGroup: "driver-board-for-aka-series", variantAxis: "Fits", variantLabel: "AKA10-9", fit: "Fits the AKA10-9 KV60. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AKA10-9 KV60, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKA10-9 KV60", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-aka.webp", "driver-board-aka-2.webp", "driver-board-aka-3.webp", "driver-board-aka-4.webp", "driver-board-aka-5.webp"] },
  { id: "driver-board-for-ake-series", name: "Driver board for AKE60-8", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 89, variantGroupName: "Driver board for AKE Series", variantGroup: "driver-board-for-ake-series", variantAxis: "Fits", variantLabel: "AKE60-8", fit: "Fits the AKE60-8 KV80. CAN and UART interface. For a 24 V motor.",
    blurb: "The driver board for the AKE60-8 KV80, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKE60-8 KV80", "Interface": "CAN and UART", "Motor rated voltage (V)": "24" }, images: ["driver-board-ake.webp", "driver-board-ake-2.webp", "driver-board-ake-3.webp", "driver-board-ake-4.webp", "driver-board-ake-5.webp"] },
  { id: "driver-board-for-ake-series-ake80-8", name: "Driver board for AKE80-8", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 145, variantGroupName: "Driver board for AKE Series", variantGroup: "driver-board-for-ake-series", variantAxis: "Fits", variantLabel: "AKE80-8", fit: "Fits the AKE80-8 KV30. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AKE80-8 KV30, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKE80-8 KV30", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-ake.webp", "driver-board-ake-2.webp", "driver-board-ake-3.webp", "driver-board-ake-4.webp", "driver-board-ake-5.webp"] },
  { id: "driver-board-for-ake-series-ake90-8", name: "Driver board for AKE90-8", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 179, variantGroupName: "Driver board for AKE Series", variantGroup: "driver-board-for-ake-series", variantAxis: "Fits", variantLabel: "AKE90-8", fit: "Fits the AKE90-8 KV35. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AKE90-8 KV35, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKE90-8 KV35", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-ake.webp", "driver-board-ake-2.webp", "driver-board-ake-3.webp", "driver-board-ake-4.webp", "driver-board-ake-5.webp"] },
  { id: "driver-board-for-akh-series", name: "Driver board for AKH70-16", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 115, variantGroupName: "Driver board for AKH Series", variantGroup: "driver-board-for-akh-series", variantAxis: "Fits", variantLabel: "AKH70-16", fit: "Fits the AKH70-16 V1.0 KV41. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AKH70-16 V1.0 KV41, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKH70-16 V1.0 KV41", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-akh.webp", "driver-board-akh-2.webp", "driver-board-akh-3.webp", "driver-board-akh-4.webp", "driver-board-akh-5.webp"] },
  { id: "driver-board-for-akh-series-akh70-48", name: "Driver board for AKH70-48", brand: "CubeMars", series: "Accessories", collection: "accessories", art: "accessory", size: 0.8, price: 115, variantGroupName: "Driver board for AKH Series", variantGroup: "driver-board-for-akh-series", variantAxis: "Fits", variantLabel: "AKH70-48", fit: "Fits the AKH70-48 V1.0 KV41. CAN and UART interface. For a 48 V motor.",
    blurb: "The driver board for the AKH70-48 V1.0 KV41, sold on its own — for a repair, or for a motor bought without one.",
    specs: { "Fits": "AKH70-48 V1.0 KV41", "Interface": "CAN and UART", "Motor rated voltage (V)": "48" }, images: ["driver-board-akh.webp", "driver-board-akh-2.webp", "driver-board-akh-3.webp", "driver-board-akh-4.webp", "driver-board-akh-5.webp"] },
];

/* Checkout methods offered. Order here is the order shown at checkout. */
window.PAYMENT_METHODS = [
  {
    id: "card", label: "Credit Card / Apple Pay", eyebrow: "Instant",
    blurb: "Pay by card, Apple Pay, or Google Pay on Stripe's hosted checkout.",
    detail: "Orders up to $5,000 pay by card straight from the cart, on Stripe's own page. For a larger order, or if you would rather be invoiced, choose this and we will send a Stripe invoice you can pay by card.",
    fee: "No surcharge"
  },
  {
    id: "ach", label: "ACH Bank Payment", eyebrow: "Recommended over $1,000",
    blurb: "Pay directly from a US bank account through Stripe.",
    detail: "The cheapest way to pay for larger orders, and the one most finance departments prefer — it is offered at checkout alongside card. Settlement takes a few business days, and we ship once it clears.",
    fee: "No surcharge", recommended: true
  },
  {
    id: "quote", label: "Request Volume Quote", eyebrow: "Over $5,000",
    blurb: "Volume pricing, scheduled releases, and custom configurations.",
    detail: "Orders over $5,000 are priced with a volume discount off list: 3% from $5,000, 5% from $10,000, 8% from $25,000. Tell us the quantity and the schedule you need and we will come back with a firm number.",
    fee: "Reply within 2 business days"
  }
];

window.FAQ = [
  {
    q: "What do you carry?",
    a: "The CubeMars line: AK integrated planetary actuators, AKE and AKA variants, AKH hollow-shaft joints, GL gimbal motors, RI and RO frameless sets, SW and DW underwater thrusters with their ESCs, and the driver boards, CAN adapters, and links that go with them."
  },
  {
    q: "How do I choose between AK, AKE, AKA, AKH and frameless?",
    a: "AK is the default: best price per Nm, decent backdrivability at low ratios, some backlash. AKE trades a little of that range for a stiffer joint with less lost motion. AKA takes radial load directly, which is what a drive wheel puts on a joint. AKH is the same idea as AK with a hollow output shaft, so power and CAN run inside the joint instead of around it, which is worth it once an arm has more than two or three degrees of freedom. Frameless sets have no housing at all and suit teams designing their own actuator geometry. If you are closing a torque loop, stay at low ratios or go direct drive."
  },
  {
    q: "How can I pay?",
    a: "Card, Apple Pay and Google Pay at checkout, or ACH bank transfer. ACH costs a fraction of card on a larger order, so we suggest it once an order passes about $1,000. Over $5,000 you get volume pricing off list: 3% from $5,000, 5% from $10,000, and 8% from $25,000. Send us the order and we come back with the discounted price rather than charging list at checkout."
  },
  {
    q: "How fast will my order arrive?",
    a: "Lead time depends on the model and the quantity, so we confirm it in writing with your quote or order confirmation rather than promising a blanket figure. ACH orders are released once the payment clears, typically three to four business days after it is initiated."
  },
  {
    q: "Do I pay tariffs or import duties?",
    a: "No. Our prices already include duty and tariffs, so there is nothing further to pay when the shipment arrives — no bill from the carrier and no customs broker chasing you after delivery. International orders are quoted individually, with any charges itemised before you pay."
  },
  {
    q: "What if a part is faulty, or I ordered the wrong one?",
    a: "Email info@picassointelligence.com with your order reference and what happened, and we send back an RMA number and the return address. Do not ship anything before you have both, or the parcel cannot be matched to an order and gets held. A unit that fails from a manufacturing defect is replaced outright for six months from delivery, with no restocking fee. Unopened parts you no longer want go back within 14 days, less a 15% restocking fee and return shipping. Once a unit has been unpacked and powered it can only come back under the warranty, so if you are unsure which model fits, ask us before you buy. That costs nothing. Shipping itself is not refunded, and where an order shipped free for passing $200 the freight we paid comes out of the refund. Refunds reach the original payment method within five business days of the parts arriving and being inspected; full terms are on the Returns page linked in the footer."
  },
  {
    q: "Can you supply something not listed here?",
    a: "Usually. We can quote across a much wider catalogue than the models listed here, including custom windings, gear ratios, connector pinouts, and shaft geometry. Send the specification."
  }
];
