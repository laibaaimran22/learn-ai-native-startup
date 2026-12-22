# Market and competitors: Ledger Desk

## 1. Competitors in four tiers

### Direct (doing the same work for the same buyers)

| Competitor | Who they serve | How they charge | Strongest case for why they win | Link |
|---|---|---|---|---|
| QuickBooks Online | Small businesses, incl. retail shops; accountants know it | $38/mo (Simple Start) to $340/mo (Advanced) | Accountants already know it; widest POS integrations; trusted brand | https://quickbooks.intuit.com/ |
| Xero | Small businesses wanting unlimited users | $27/mo (Early) to $97/mo (Established) | Unlimited users on every plan; clean bank feeds; accountant network | https://www.xero.com/ |
| Zoho Books | Budget-conscious small shops | Free to $275/mo; Standard $15/mo billed annually | Lowest paid entry price; free plan under $50k revenue | https://www.zoho.com/books/ |
| Wave | Very small shops on a tight budget | Free Starter; Pro $19/mo | Free accounting core; good enough for one shop | https://www.waveapps.com/ |
| FreshBooks | Service-led retailers who invoice | $23/mo (Lite) | Easy invoicing and expenses | https://www.freshbooks.com/ |
| Sage Accounting | Small shops wanting guided setup | $10-$20/mo | Low-cost start; guided setup | https://www.sage.com/ |
| Kashoo | Owners wanting simple bookkeeping | $20-$30/mo flat | One simple plan, unlimited users | https://kashoo.com/ |

**Incumbent API and marketplace (for piggyback route):**
- QuickBooks Online: stable REST API (POST/GET for bills, invoices, customers, vendors, journal entries). OAuth 2.0. App marketplace (QuickBooks App Store) with millions of users. API writes supported. Source: https://developer.intuit.com/app/developer/qbo/docs/learn/explore-the-quickbooks-online-api
- Xero: stable REST API (POST/PUT for transactions). OAuth 2.0. Xero App Store. API writes supported. Source: https://developer.xero.com/documentation/api/accounting/overview

### Indirect (solving the same problem another way, including doing nothing)

| Competitor | Who they serve | How they charge | Strongest case for why they win |
|---|---|---|---|
| Part-time bookkeeper | Shops that want a person | $200-$500/mo (typical) | Human judgment; owner doesn't touch the books |
| Local accounting firm | Shops wanting full service | $500-$2,000/mo | CPA on staff; handles taxes too |
| Spreadsheet (Excel/Google Sheets) | DIY owners | Free (time cost) | Already there; owner controls it; no learning curve |
| Doing nothing | Owners who fall behind | Free (costs: overdraft fees, late discovery) | No effort; no new tool to learn |
| Bank's own tools | Bank customers | Free with account | Already trusted; bank data is already there |

### Possible acquirers

| Company | Why they might buy | Link |
|---|---|---|
| Intuit (QuickBooks) | Add AI bookkeeping to their platform | https://www.intuit.com/ |
| Xero | Add AI features to compete with Intuit | https://www.xero.com/ |
| Zoho | Bundle into Zoho One | https://www.zoho.com/ |
| A bookkeeping franchise (e.g., Bench, Bookkeeper360) | Add software to their service | https://bench.co/ |

### Adjacent players (could move in)

| Company | Why they could move in | Link |
|---|---|---|
| POS systems (Square, Lightspeed) | Already have sales data; adding books is natural | https://squareup.com/ |
| Bank apps (Chase, Mercury) | Already have transaction data; adding categorization | https://www.chase.com/ |
| AI assistants (ChatGPT, Claude) | Owners may just ask AI to do their books | https://openai.com/ |

---

## 2. What their customers complain about

Grouped complaints from public reviews (Reddit, G2, Capterra, TrustRadius). No reviewer's name copied.

### QuickBooks Online
- Customer service is poor and slow. (Reddit r/smallbusiness, G2)
- Bank feeds break and disconnect regularly. (Reddit, G2)
- Basic features paywalled behind higher tiers. (Reddit)
- Syncing duplicates transactions. (G2)
- Too complex for non-bookkeepers. (Reddit, App Store reviews)
Source: https://www.reddit.com/r/smallbusiness/comments/1ol676q/quickbooks_is_driving_me_nuts_what_do_you/ and https://www.g2.com/products/intuit-quickbooks/reviews

### Xero
- MFA issues unresolved for years. (Reddit)
- Bank feeds disconnect. (Reddit)
- Caps on invoices and bills on Early plan. (review sites)
Source: https://www.reddit.com/r/smallbusiness/comments/1h6h92x

### Zoho Books
- Customer service overseas; language gap. (Reddit)
- Bank feeds break 6+ times a year; fixes take weeks. (Reddit)
- Lack of action on critical issues. (Reddit)
Source: https://www.reddit.com/r/smallbusiness/comments/1h6h92x

### Sage Accounting
- Reporting lacks flexibility and customization. (TrustRadius)
- Bank connectivity and reconciliation issues. (TrustRadius)
- UI challenging for some small business users. (TrustRadius)
Source: https://www.trustradius.com/products/sage-accounting/reviews/company-size/small-business

### Wave
- Too small; missing features many businesses need. (Reddit)
- Less stock depth. (review sites)
Source: https://www.reddit.com/r/smallbusiness/comments/1h6h92x

### Bookkeepers (human)
- Assigned bookkeeper had no experience with the tools needed (Shopify, Gusto). (Yelp)
- Quotes understated; costs higher than expected. (Yelp)
Source: https://www.yelp.com/biz/ledger-pros-seattle

---

## 3. Market size (bottom-up)

### Assumptions

1. **Buyers in the beachhead:** independent retail shops with 1-3 outlets in the US. Source: US Census Statistics of U.S. Businesses 2022 — 643,115 retail firms with fewer than 500 employees, running 718,945 establishments. Source: https://localbusinesssupports.com/news/independent-retail-2026. I assume ~93% of these firms have 1-3 outlets = ~600,000 shops.
2. **What each spends today on the problem:** $100/month average ($1,200/year). This is a blend of owners who pay a part-time bookkeeper ($200-$500/mo) and those who do it themselves ($0). Source: problem.md and Reddit reviews. This is an estimate; interviews in step 12 will test it.
3. **Reachable share (SAM):** 10% of TAM in 3 years, via trade groups and regional networks. Source: vertical-decision.md beachhead (owners in a trade group).
4. **Realistic win (SOM):** 1.7% of SAM in 3 years (1,000 of 60,000). Conservative for a new entrant.

### TAM (total addressable market)

600,000 shops × $1,200/year = **$720 million/year**

### SAM (serviceable addressable market)

60,000 shops × $1,200/year = **$72 million/year**

### SOM (serviceable obtainable market, 3 years)

1,000 shops × $600/year (software price) = **$600,000/year**

**Headline (smallest defensible number): $600,000/year (SOM).**

---

## 4. Who decides

| Role | Person | What they do |
|---|---|---|
| Budget holder | Shop owner | Signs every purchase; decides alone (no committee for a small shop) |
| Influencer | Part-time bookkeeper or accountant | Recommends or blocks tools that change their workflow |
| Influencer | Spouse or family member | Often involved in small shop finances |
| Blocker | Shop owner's current bookkeeper | May resist a tool that reduces their hours |
| Blocker | Bank or POS provider | If they offer free bookkeeping, owners won't switch |

Source: vertical-decision.md (test 4: "A buyer with a budget can say yes without a committee" scored 2).

---

## 5. Three trends

| # | Trend | Type | Effect | Source |
|---|---|---|---|---|
| 1 | No federal e-invoicing mandate in the US; B2B e-invoicing is voluntary. 1099-NEC threshold raised to $2,000 for 2026. | Regulatory | Tailwind: more bookkeeping work from reporting requirements; no forced migration to a mandated format | https://invoiceonline.com/the-entrepreneur-s-handbook/finance-and-accounting/invoicing/future-of-invoicing-what-us-small-businesses-should-know |
| 2 | 74% of SMB owners are using or testing AI tools (Bluevine 2026); but 78% don't fully trust AI for low-level tasks without oversight. | Technological | Mixed: tailwind for adoption, headwind for AI bookkeeping specifically (trust gap) | https://www.bluevine.com/blog/small-business-ai-trends-report-2026 |
| 3 | Independent retail growing outside major metros; 130,000+ independent retailers tracked by Faire, growth concentrated in smaller cities. | People | Tailwind: more independent shops to serve, in reachable areas | https://www.faire.com/news/faire-independent-retail-report-july-22-2026 |

---

## 6. The road to scale

### My guess (written before AI argued)

- Target valuation: $50 million.
- Revenue multiple: 5x (assumption; multiples move with growth, margins, retention and market conditions).
- Price: $600/year per customer ($50/month).
- Verdict guess: one market can't carry it; need an expansion path.

### AI's calculation

- Revenue needed: $50M / 5 = **$10 million/year**.
- Monthly: $10M / 12 = **$833,333/month**.
- Customers needed: $10M / $600 = **16,667 customers**.
- Share of SAM: 16,667 / 60,000 = **27.8%**.

27.8% of SAM is too high for one market. One market can't carry it.

### Expansion path

1. **Beachhead (year 1-2):** Independent retail shops, 1-3 outlets, US. SAM: 60,000 shops, $72M.
2. **Adjacent market 1 (year 2-3):** Restaurants and cafes with 1-3 outlets, US. Same job (monthly close), new buyer. Estimated SAM: 40,000 shops, $48M.
3. **Adjacent market 2 (year 3-4):** Bookkeepers serving small retailers. Sell to them; they serve owners. Estimated SAM: 50,000 bookkeepers, $30M.
4. **Adjacent market 3 (year 4-5):** UK or Canada. Same buyer, new country. Estimated SAM: 30,000 shops, $36M.

Combined SAM across path: ~$186M. Customers needed (16,667) = 9% of combined SAM. Defensible.

### Sceptical investor's argument (the opposite)

Even with the expansion path, 16,667 paying customers at $50/month is ambitious for a solo founder with no sales team. The trust gap (78% don't fully trust AI) means conversion will be low. The market is real but small; this is more likely a strong profitable company than a venture-scale one. The $50M target may be too high.

### My verdict (in my own words)

This is a strong profitable company in a smaller market, not a venture-scale one. The market is real and the problem is real, but one market can't carry a $50M valuation. The expansion path (restaurants, bookkeepers, UK/Canada) is the way to grow, but each step needs its own proof. I will aim for $10M revenue first and revisit the valuation target after the first 100 customers.
