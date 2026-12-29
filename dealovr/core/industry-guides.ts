// Editorial examples are hypothetical operating scenarios, never listing data.
type Guide = {
  topic: string;
  sampleScope?: string;
  focus: string;
  earnings: number;
  checks: [string, string, string];
  question: string;
  answer: string;
  related: [string, string];
};
export const guides: Record<string, Guide> = {
  Cleaning: {
    topic: "Cleaning business",
    focus:
      "See how contract renewals, crew costs and travel between jobs shape the earnings a buyer can take over.",
    earnings: 180000,
    checks: [
      "Group recurring contracts by renewal month. Flag sites that need the customer’s approval to change providers.",
      "Match each site’s monthly fee to payroll, supplies and travel time. Start with the five largest contracts.",
      "List shifts the owner covers personally and what a relief supervisor would charge for them.",
    ],
    question: "How much does one lost cleaning contract change the estimate?",
    answer:
      "A site paying $4,000 a month might cost $3,000 a month to serve. If all those costs disappear when the contract ends, annual earnings fall by $12,000. At 2.30×, the estimate falls by $27,600. Check which payroll costs actually go away.",
    related: ["Landscaping", "Laundromats"],
  },
  Landscaping: {
    topic: "Landscaping business",
    focus:
      "Separate recurring mowing routes from one-time installations and check what the crews earn between seasons.",
    earnings: 150000,
    checks: [
      "Map weekly stops by crew and include paid driving time in each route’s hours.",
      "Compare maintenance renewals with project invoices over two full seasons. Separate storm work from ordinary demand.",
      "Record engine hours, remaining payments and the next large repair for each truck and mower.",
    ],
    question: "Why does route density matter to a buyer?",
    answer:
      "Saving 20 minutes of driving per crew per day across three crews frees one crew-hour each day. Over 200 working days that is 200 crew-hours. Check whether nearby jobs can fill those hours before counting any extra income.",
    related: ["Cleaning", "HVAC"],
  },
  HVAC: {
    topic: "HVAC business",
    focus:
      "Check service plan renewals, installation margins and who can run dispatch when the owner steps away.",
    earnings: 250000,
    checks: [
      "Reconcile paid service agreements with scheduled visits and outstanding prepaid work.",
      "Split equipment sales, installations and repair calls. Compare gross profit after parts and technician time.",
      "Identify who estimates replacements, handles callbacks and supervises the field team. Document backup coverage.",
    ],
    question: "How do prepaid service plans affect a handover?",
    answer:
      "Suppose 400 households have each paid for two visits and one visit per household remains. At $45 in direct cost per visit, the incoming team still has $18,000 of work to fund. Reconcile those visits against the cash and obligations included in the deal.",
    related: ["Plumbing", "Electrical and mechanical contracting"],
  },
  Laundromats: {
    topic: "Laundromat",
    focus:
      "Check washer turns against utility bills and assess the lease, equipment age and cash collections together.",
    earnings: 90000,
    checks: [
      "Compare card exports and coin counts with water use by month. Track wash-and-fold revenue separately.",
      "Build a machine register with model, age, downtime and repair history. Request costs for the next replacements.",
      "Read the remaining lease term alongside rent increases and options to extend. Confirm which fixtures belong to the landlord.",
    ],
    question: "How can a buyer check washer revenue?",
    answer:
      "Twenty machines averaging four paid turns a day at $5 per wash would generate $12,000 over 30 days. Reconcile that figure with actual machine logs and deposits. Add dryer revenue separately and allow for refunds and outages.",
    related: ["Car washes", "Cleaning"],
  },
  "Coffee shops": {
    topic: "Coffee shop",
    focus:
      "Compare morning traffic, average tickets and rent with what the café earns after staffing each shift.",
    earnings: 80000,
    checks: [
      "Export transactions by hour and weekday. Compare school holidays and office closures with an ordinary trading week.",
      "Price the milk, beans, packaging and waste in the best-selling drinks. Check pastry spoilage separately.",
      "Match opening shifts to the payroll roster. Record the owner’s bar hours and any equipment tied to a supplier agreement.",
    ],
    question: "Would an extra hour of opening pay for itself?",
    answer:
      "If the last hour brings in 12 orders at $6, that is $72 in sales. After $24 in ingredients and $36 in additional wages, only $12 remains before utilities and cleanup. Repeat the check across several weeks before projecting longer hours.",
    related: ["Bakeries", "Restaurants"],
  },
  Restaurants: {
    topic: "Restaurant",
    focus:
      "Trace dine-in and delivery sales through to cash flow, including platform fees, kitchen labor and occupancy costs.",
    earnings: 120000,
    checks: [
      "Match point-of-sale reports to deposits after refunds, tips and delivery platform deductions.",
      "Review food purchases, waste and labor by service period. Highlight shifts covered by the chef-owner.",
      "Compare lease renewal dates with planned kitchen repairs and ask which equipment transfers with the premises.",
    ],
    question: "How do delivery orders change the economics?",
    answer:
      "On a $40 order with a $10 platform fee, $13 of ingredients and $2 of packaging, $15 remains before labor and overhead. Use actual platform statements to compare that with a $40 order served in the dining room.",
    related: ["Coffee shops", "Bakeries"],
  },
  Bakeries: {
    topic: "Bakery",
    focus:
      "Measure batch yields, wholesale returns and the early shifts a new owner would need to cover.",
    earnings: 100000,
    checks: [
      "Cost the highest-volume recipes using actual yields after breakage, samples and unsold stock.",
      "Separate retail and wholesale accounts. Check return credits, payment dates and delivery miles for each wholesale route.",
      "Document the baker’s schedule, recipe access, oven maintenance and spare production capacity.",
    ],
    question: "What does waste do to the cost per loaf?",
    answer:
      "A batch costing $180 in ingredients and direct labor yields 100 loaves. Selling all of them costs $1.80 per loaf sold. If only 80 sell, that rises to $2.25 before rent and delivery. Compare daily bake sheets with actual sales.",
    related: ["Coffee shops", "Restaurants"],
  },
  Plumbing: {
    topic: "Plumbing business",
    focus:
      "Trace earnings from dispatched service calls and separate those jobs from larger construction contracts.",
    earnings: 220000,
    checks: [
      "Compare billed service hours with technician time sheets. Flag repeat visits under warranty.",
      "Review contractor balances by age and separate cash already received from money held back until completion.",
      "List who quotes jobs and handles emergency calls. Confirm which vehicles and drain inspection tools transfer.",
    ],
    question: "How can callbacks hide the cost of a job?",
    answer:
      "Ten unpaid callbacks per month at two technician hours each consume 240 hours per year. At a hypothetical $40 per paid hour, that is $9,600 of labor. Check whether payroll already includes it before adjusting reported earnings.",
    related: ["HVAC", "Electrical and mechanical contracting"],
  },
  "Automotive repair": {
    topic: "Auto repair shop",
    focus:
      "Check billed labor per bay, parts margins and the role of the technicians customers come back to see.",
    earnings: 180000,
    checks: [
      "Reconcile repair orders with posted labor hours and technician pay. Identify repeat warranty work.",
      "Compare parts invoices with customer tickets after credits and core returns.",
      "Verify lift service records, diagnostic subscriptions and which tools belong to individual mechanics.",
    ],
    question: "Do more bays mean a shop can earn more?",
    answer:
      "Four staffed bays with eight hours each provide 32 bay-hours per day. If only 20 hours are billed, compare wait times for parts, unfilled appointments and technician availability before budgeting for another lift.",
    related: ["Car washes", "Trucking"],
  },
  "Car washes": {
    topic: "Car wash",
    focus:
      "Check active memberships against wash counts, utilities, site access and equipment downtime.",
    earnings: 200000,
    checks: [
      "Match recurring payments to active memberships after failed cards, promotions and cancellations.",
      "Break out wash counts by plan and retail ticket. Compare chemical, water and power usage per wash.",
      "Ask for tunnel or bay downtime logs and a replacement schedule. Confirm whether the property is included.",
    ],
    question: "How much cash do memberships actually bring in?",
    answer:
      "At $30 a month, 600 memberships would bill $18,000. If 40 payments fail and remain unpaid, collections fall to $16,800 before fees. Compare the payment report with bank deposits and check how often those members use the wash.",
    related: ["Automotive repair", "Laundromats"],
  },
  "Electrical and mechanical contracting": {
    topic: "Electrical & mechanical contractor",
    focus:
      "Read the signed backlog alongside remaining labor, materials and the timing of customer payments.",
    earnings: 300000,
    checks: [
      "Separate signed contracts from quotes. For each job, record approved changes and remaining costs.",
      "Compare billed work with actual project progress, material commitments and amounts withheld by customers.",
      "Identify the estimators and field supervisors each project depends on. Confirm handover requirements with the customer.",
    ],
    question: "How much of a backlog could turn into profit?",
    answer:
      "If $500,000 of uncompleted work requires $310,000 in material and $140,000 in field labor, $50,000 remains before overhead. Another $25,000 in unpriced work would halve that contribution. Check change orders job by job.",
    related: ["Plumbing", "HVAC"],
  },
  "Accounting and tax practices": {
    topic: "Accounting & tax practice",
    focus:
      "Review client retention, seasonal workload and how much of the practice depends on the selling partner.",
    earnings: 200000,
    checks: [
      "Group anonymous client IDs by annual filing, monthly bookkeeping and advisory work. Check year-over-year retention by fees.",
      "Compare billed fees to collections, write-offs and unbilled hours after the busiest filing period.",
      "Map client relationships to staff. Plan introductions and a handover schedule without sharing private client records.",
    ],
    question: "Why compare retained fees as well as client counts?",
    answer:
      "A practice can keep 95 of 100 clients and lose a quarter of its annual fees if five large clients leave. Compare the prior-year fees of returning clients with total prior-year fees to see how much of the book stayed.",
    related: ["Dental practices", "Cleaning"],
  },
  "Dental practices": {
    topic: "Dental practice",
    focus:
      "Separate collections by provider and check whether hygiene visits, staff and equipment can support a transition.",
    earnings: 240000,
    checks: [
      "Use aggregate reports to reconcile production, adjustments and actual collections by provider. Exclude patient identifiers.",
      "Compare completed recall visits with the available hygiene schedule, separating cancellations from unfilled capacity.",
      "Document the owner’s clinical hours, associate coverage and the age and maintenance costs of each operatory.",
    ],
    question: "Why do collections and production differ?",
    answer:
      "A practice may record $100,000 of work, make $15,000 of adjustments and collect $75,000 against that work to date. Follow the remaining $10,000 through the receivables report before assuming it will be collected.",
    related: ["Accounting and tax practices", "HVAC"],
  },
  "Apparel stores": {
    topic: "Clothing store",
    focus:
      "Check inventory age, returns and markdowns before comparing a shop’s earnings with other apparel retailers.",
    earnings: 95000,
    checks: [
      "Group stock by season and last sale date. Compare the recorded cost of old sizes with their realistic clearance price.",
      "Reconcile online returns and exchanges with store sales and processor payouts.",
      "Confirm the inventory included at closing, outstanding supplier orders and how much stock is held on consignment.",
    ],
    question: "How can a markdown change the value of stock?",
    answer:
      "If 300 items cost $30 each but only sell for $20 on clearance, potential receipts are $6,000 against a recorded cost of $9,000. Check selling costs and how the purchase agreement treats inventory before adjusting the offer.",
    related: ["Coffee shops", "Bakeries"],
  },
  Trucking: {
    topic: "Trucking company",
    focus:
      "Measure earnings across loaded and empty miles, then check driver coverage and upcoming fleet costs.",
    earnings: 350000,
    checks: [
      "Reconcile dispatch records and fuel statements with mileage by tractor. Include empty return trips.",
      "Compare direct shipper and broker revenue after fuel surcharges, wait time and driver pay.",
      "Match truck titles and lease balances to maintenance records. Identify upcoming replacements and periods off the road.",
    ],
    question: "What difference do empty miles make?",
    answer:
      "A load paying $2,400 for 1,000 loaded miles earns $2.40 per loaded mile. Adding 200 unpaid return miles brings revenue down to $2.00 per mile driven. Use all miles when comparing that figure with running costs.",
    related: ["Moving and shipping", "Automotive repair"],
  },
  "Moving and shipping": {
    topic: "Moving & shipping business",
    focus:
      "Compare booked moves, deposits and crew utilization across peak months and quieter weeks.",
    earnings: 140000,
    checks: [
      "Separate confirmed jobs, cancellable quotes and deposits. Match each payment to a scheduled move.",
      "Track paid crew hours from dispatch through the return trip. Flag unpaid waiting time and extra stops.",
      "Check damage claims by job type and identify which trucks, storage arrangements and packing supplies are included.",
    ],
    question: "How should a buyer read customer deposits?",
    answer:
      "Thirty upcoming moves with a $200 deposit each represent $6,000 already collected. Check who keeps that cash, who pays the crew and what customers still owe. The incoming operator may have to deliver the moves after the seller receives the deposits.",
    related: ["Trucking", "Cleaning"],
  },

  "E-commerce": {
    topic: "E-commerce business",
    sampleScope: "Websites and ecommerce businesses",
    focus:
      "Follow an order from checkout to bank deposit and see how returns, ad costs and old stock affect the cash a store generates.",
    earnings: 180000,
    checks: [
      "Match orders to processor payouts after refunds, chargebacks and sales tax. Reconcile marketplace and direct sales separately.",
      "Compare first orders and repeat orders after landed product costs, fulfillment, advertising and returns. Flag discounts that only ran once.",
      "Count aging inventory by SKU. Record open purchase orders, supplier deposits and exactly which stock the asking price covers.",
    ],
    question: "How much room is there to pay for a new customer?",
    answer:
      "A $75 order costs $30 in goods, $12 to ship and process, and $8 in expected returns. That leaves $25 before advertising and overhead. At $22 per first order in ad spend, only $3 remains. Use repeat purchases from the same customers to check whether the economics improve.",
    related: ["Software", "Apparel stores"],
  },
  Software: {
    topic: "Software company",
    sampleScope:
      "Software and app companies, including businesses without subscriptions",
    focus:
      "Check recurring revenue, customer losses and the cost of replacing a founder who writes code or handles support.",
    earnings: 220000,
    checks: [
      "Match billing exports to receipts. Separate subscriptions from setup projects, lifetime deals and usage charges.",
      "Track what the same customers paid at the start and end of each quarter. Show upgrades and cancellations separately from new sales.",
      "Document maintenance hours, cloud costs, support coverage and who owns the code. Review third-party services the product depends on.",
    ],
    question: "Can new subscriptions hide customer losses?",
    answer:
      "Start with $20,000 in monthly recurring revenue. Losing $3,000 and gaining $1,000 in upgrades leaves $18,000 from existing customers, or 90% net revenue retention for the period. Adding $4,000 from new customers brings the total to $22,000. A buyer should see both numbers. The calculator uses earnings, not a multiple of recurring revenue.",
    related: ["E-commerce", "Accounting and tax practices"],
  },
  "Metal manufacturing": {
    topic: "Metal fabrication shop",
    sampleScope: "Metal product manufacturers",
    focus:
      "Test quoted margins against actual shop hours, rework and scrap before valuing a fabrication business.",
    earnings: 260000,
    checks: [
      "Choose three completed jobs. Match quoted steel, machine time, setup and finishing costs to purchase invoices and time sheets.",
      "List machine age, service records and financing balances. Identify tooling owned by customers and equipment leased by the shop.",
      "Separate signed orders from open quotes. Check how much work depends on a single estimator, programmer or major customer.",
    ],
    question: "What happens if setup runs over budget?",
    answer:
      "A batch of 200 parts sells for $8,000 and costs $6,200 to produce as quoted. An extra eight setup hours at $75 an hour adds $600. The job now contributes $1,200 before overhead, down from $1,800. Check whether the extra setup repeats on each batch.",
    related: ["Electrical and mechanical contracting", "Automotive repair"],
  },
  "Property management": {
    topic: "Property management business",
    focus:
      "Separate management fees from rent collected for owners. Measure the effect of losing a landlord with several properties.",
    earnings: 160000,
    checks: [
      "Reconcile a month of rent rolls with actual fee invoices. Separate pass-through owner funds from management income.",
      "Group units by landlord and renewal date. Review transfer terms and notice periods on the largest management agreements.",
      "Compare recurring management fees with leasing, inspection and maintenance charges. Record after-hours coverage and staff workload.",
    ],
    question: "What is one multi-unit client worth in fees?",
    answer:
      "One owner with 20 units paying $1,500 in collected monthly rent per unit generates $30,000 in rent. At an 8% management fee, the manager earns $2,400 per month, or $28,800 per year at full collection. Deduct the costs that would disappear with that contract to estimate the earnings at risk.",
    related: ["Cleaning", "Landscaping"],
  },
  "Pest control": {
    topic: "Pest control business",
    focus:
      "Review service frequency, repeat visits and drive time to see how much each customer route contributes.",
    earnings: 105000,
    checks: [
      "Count paying accounts by service frequency. Reconcile cancellations and missed appointments with the last year of invoices.",
      "Compare paid stops with free callbacks and guarantee visits. Include technician time, supplies and mileage in the cost per stop.",
      "Map route clusters and note who manages scheduling. Check which contracts and vehicles are part of the transfer.",
    ],
    question: "How expensive are free return visits?",
    answer:
      "A route with 500 paid stops in a month and a 6% callback rate adds 30 unpaid visits. At $35 of direct cost per return, that uses $1,050 in the month. Check the service log before projecting this pattern across seasons, and avoid subtracting expenses already in payroll.",
    related: ["Landscaping", "Cleaning"],
  },
  "Pet grooming": {
    topic: "Pet grooming business",
    focus:
      "Compare repeat bookings, grooming time and staff retention to see which appointments can continue after a sale.",
    earnings: 85000,
    checks: [
      "Count completed appointments by groomer and service type. Exclude canceled bookings and reconcile deposits against completed visits.",
      "Compare hours used for each service with prices, commissions, supplies and cleaning time. Separate retail items from grooming.",
      "Identify regulars who book only with the owner. Prepare a transition calendar with staff coverage and outstanding prepaid packages.",
    ],
    question: "What does replacing the owner’s shifts cost?",
    answer:
      "If a working owner completes 20 grooms a week and a replacement would cost $32 per groom, covering 48 weeks costs $30,720 before additional employer costs. Compare that staffing scenario with a buyer who plans to take those shifts personally.",
    related: ["Gyms and fitness centers", "Cleaning"],
  },
  "Child care": {
    topic: "Child care center",
    sampleScope: "Day care and child care centers",
    focus:
      "Compare enrollments with actual tuition collections and staffing costs room by room.",
    earnings: 130000,
    checks: [
      "Use anonymous classroom totals to compare paid seats, part-time schedules and actual attendance. Keep children's personal details out of sale materials.",
      "Reconcile tuition deposits, discounts, subsidies and outstanding balances with collected revenue. Separate registration fees from tuition.",
      "Check operating hours against staffing schedules. Review classroom capacity, lease terms and local operating requirements before planning enrollment changes.",
    ],
    question: "How do empty seats affect monthly cash flow?",
    answer:
      "In a room set up for 16 full-time places, 13 paid places at $1,100 each bring in $14,300 a month. Two extra enrollments would add $2,200 in tuition. Check the extra staffing and meal costs before counting any of that increase as profit.",
    related: ["Gyms and fitness centers", "Property management"],
  },
  "Gyms and fitness centers": {
    topic: "Gym",
    sampleScope: "Gyms and fitness centers",
    focus:
      "Compare active paying members, frozen accounts and trainer costs before estimating what a fitness center could sell for.",
    earnings: 90000,
    checks: [
      "Reconcile memberships with actual bank receipts after freezes, failed payments and refunds. Separate monthly members from prepaid plans.",
      "Compare class attendance to instructor costs by time slot. Identify classes the owner currently teaches and check trainer availability.",
      "List equipment leases and expected replacements. Reconcile prepaid training sessions still owed to members with the proposed handover.",
    ],
    question: "How many members need to join to keep revenue flat?",
    answer:
      "A gym starts the month with 600 members at $50 each. If 30 leave and new members pay an introductory $30, replacing the lost $1,500 in monthly fees takes 50 new members at that rate. Compare collections again after the introductory period ends.",
    related: ["Pet grooming", "Child care"],
  },
};
