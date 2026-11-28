/* =====================================================================
   Tactics & Analytics Problem-Solution Command Center (All 5 Sports)
   Covers: Injuries · Tactics · Transfers/Roster · Funds/Cap · Legal
   ===================================================================== */
const AN_CATS=[
  ['overview','Overview','All 5 problem pillars at a glance'],
  ['injuries','Injuries & Load','Availability, rehab, workload & rotation'],
  ['tactics','Tactics & Systems','Matchup breakdowns, shapes & in-game fixes'],
  ['transfers','Transfers & Roster','Recruitment, trades, value & depth'],
  ['funds','Funds & Cap','FFP/PSR, salary cap, payroll & sustainability'],
  ['legal','Legal & Rules','Disciplinary, contracts, visas & governance'],
  ['solver','Case Solver','Generate & save a tailored action plan']
];

const AN_DB={
  soccer:{
    label:'Football (Soccer)',
    governing:'FIFA / UEFA / Domestic Leagues',
    kpis:[['Key tactical KPI','xG diff & PPDA'],['Financial rule','UEFA SCR ≤ 70% / PSR'],['Medical trigger','ACWR > 1.50 sprint load']],
    injuries:[
      {id:'sc-i1',title:'Soft-tissue (hamstring/groin) cluster during 3-match weeks',sev:'Critical',
       diag:'High-intensity sprint volume spikes (>30% week-over-week) when clubs play league + European midweek games without rotating full-backs and wingers. Press-heavy teams with narrow benches suffer cascading muscle tears.',
       kpi:'ACWR > 1.50 · >900m high-speed running per match · <72h recovery window',
       short:'Shift from man-oriented high press (PPDA ~8) to a compact 4-4-2 mid-block (PPDA ~13) after minute 60; cap returning players at 60–65 minutes; use all 5 substitutions pre-planned around GPS red zones.',
       long:'Adopt micro-dosed eccentric Nordic/isometric strength blocks every 48h, expand versatile 2-position squad profiles (e.g., inverted FB/DM), and institute an automated 270-minute 10-day rotation ceiling.',
       impact:'Reduces non-contact hamstring incidence by 25–40% and preserves late-game pressing intensity.',
       steps:['Audit last 14 days of minutes for full-backs & wingers','Switch to mid-block rest defense when leading by 1+ after 65′','Pre-schedule 3rd/4th subs before fatigue threshold','Promote 1–2 academy U21 runners for cup/early rotations']},
      {id:'sc-i2',title:'Long-term ACL/knee loss of primary creator or #6 anchor',sev:'Critical',
       diag:'Losing a single-pivot #6 or primary chance creator collapses build-up progression and exposes center-backs to direct transition balls.',
       kpi:'Progressive passes/90 drop > 22% · Opponent fast-break xG spikes > +0.35/90',
       short:'Convert from a single pivot (4-3-3) to a double pivot (4-2-3-1 or 3-2-5) so two midfielders share progressive passing and screening duties; invert a technical full-back into midfield.',
       long:'Run a phased 9-month return-to-play protocol with limb-symmetry index > 95% before competitive starts; trigger emergency loan or winter recruitment targeting progressive-carry + duel win-rate profiles.',
       impact:'Stabilizes xGA within 2–3 matches and avoids rushing the injured star into re-tear risk.',
       steps:['Switch base build-up to 3-2 rest defense','Assign set-piece & final-third delivery to secondary creator','Scout short-term loan with >85% pass completion under pressure']},
      {id:'sc-i3',title:'Goalkeeper injury crisis & ball-playing drop-off',sev:'High',
       diag:'Backup keepers often lack the sweeper-keeper footwork of the starter, causing panic turnovers inside the defensive third if build-up patterns stay unchanged.',
       kpi:'Press-induced turnovers in own third · Launch % jump > +18%',
       short:'Lower the defensive line by 5–7 meters, simplify goal-kick routines to wide full-back outlets or target-man aerial duels, and remove risky central passes through the 6-yard box.',
       long:'Maintain a 3-keeper hierarchy with a dedicated U21 ball-playing understudy; check league Emergency Goalkeeper Loan regulations if fewer than 2 fit senior keepers remain.',
       impact:'Cuts high-value defensive errors by >50% during the backup stint.',
       steps:['Lower defensive line & tighten CB-GK spacing','Add direct wide/target-man outlet on goal kicks','Verify league emergency loan eligibility']}
    ],
    tactics:[
      {id:'sc-t1',title:'Struggling to break down a compact 5-4-1 low block',sev:'High',
       diag:'Slow U-shaped circulation around the box lets defenders shift effortlessly; crossing blindly into 3 tall center-backs yields low-xG headers (<0.06 xG/shot).',
       kpi:'Field tilt > 70% but Open-Play xG < 0.90 · Cross completion < 18%',
       short:'Pin the back five with 5 attackers across the last line (3-2-5), overload one half-space with winger + #8 + overlapping/underlapping FB, then execute rapid weak-side switches and cut-backs to the penalty spot.',
       long:'Train automated third-man runs into the channel, add a high-volume outside-the-box shooter to force the block to step out, and dedicate 20% of weekly training to attacking set-piece routines.',
       impact:'Lifts open-play xG vs low blocks by +0.45 to +0.70 per match.',
       steps:['Occupy all 5 vertical lanes in 3-2-5','Replace hopeful lofted crosses with low cut-backs','Target 2-v-1 overloads against the wing-back','Use quick free-kicks & near-post flicks on corners']},
      {id:'sc-t2',title:'Vulnerable to counter-attacks & transitions after losing possession',sev:'Critical',
       diag:'Both full-backs push high simultaneously without a 3+2 rest-defense structure, leaving center-backs isolated 2-v-2 in 45 meters of open space.',
       kpi:'Opponent counter-attack shots > 3.5/90 · Conceded xG/shot > 0.14',
       short:'Lock one full-back back to form a back three in possession (3-2 rest defense), assign an aggressive 5-second counter-press trap on ball loss, and instruct the #6 to commit tactical fouls cleanly in the middle third.',
       long:'Recruit recovery-pace center-backs (>33 km/h top speed) and coach collective compactness (<30m vertical team length) during final-third possession.',
       impact:'Cuts opponent big chances on transitions by 35–50%.',
       steps:['Enforce 3-2 rest defense before full-back overlaps','Drill 5-second counter-press triggers on sideline turnovers','Reduce vertical distance between CBs and #6']},
      {id:'sc-t3',title:'Leaking goals from defensive set pieces (corners & wide free-kicks)',sev:'High',
       diag:'Pure man-marking gets destroyed by legal screening/blocking runs; pure zonal leaves free run-ups for late-arriving aerial threats.',
       kpi:'Set-piece xGA > 0.35/90 · First-contact win rate < 58%',
       short:'Switch to a hybrid zonal-man system: 3 dominant headers guarding the 6-yard corridor (near post, center, far post), 4–5 man-markers tracking runners body-to-body, and 1–2 edge-of-box rebound sweepers.',
       long:'Hire or designate a dedicated set-piece analyst to scout opponent corner patterns every week and adjust near-post screens match by match.',
       impact:'Saves 5–8 conceded goals across a 38-game league campaign.',
       steps:['Place top 3 aerial winners across the 6-yard zone','Assign dedicated blocker-disruptors on opponent #1 header','Keep 1 fast outlet high to pin 2 opponent defenders back']}
    ],
    transfers:[
      {id:'sc-tr1',title:'Replacing a €100m+ star without overpaying in an inflated market',sev:'Critical',
       diag:'Buying a like-for-like marquee name burns the entire budget on one player and inflates the wage ceiling across the dressing room.',
       kpi:'Fee/market-value ratio > 1.35 · Wage-to-turnover jump > +6%',
       short:'Split the departed star’s statistical output across two complementary age-21–24 signings from Tier-2 selling leagues (e.g., Portugal, Netherlands, Ligue 1, Bundesliga) whose underlying per-90 metrics (xG+xA, progressive carries) rank top-10%.',
       long:'Build a 3-window succession pipeline for every starter >27 years old so negotiations start 12 months before a sale, never on deadline week.',
       impact:'Saves €35–60m in net fee premium while raising overall squad floor.',
       steps:['Decompose star’s output into 3 measurable per-90 roles','Shortlist under-24 targets with ≤2 years left on contract','Structure fees with 20–25% appearance/qualification add-ons']},
      {id:'sc-tr2',title:'Expiring contract (Bosman) leverage risk on core assets',sev:'High',
       diag:'Letting a prime-age starter enter the final 12 months destroys transfer leverage and risks a €0 exit when Bosman pre-contracts open 6 months before expiry.',
       kpi:'Core players with ≤18 months remaining · Unprotected market value €m',
       short:'Enforce a strict 24-month renew-or-sell rule: present a final performance-weighted extension at 22 months left; if rejected, actively market the player in the summer window while 2+ buyers can bid.',
       long:'Include club-controlled +1 year option clauses in all new under-25 deals and tie automatic salary escalators to UEFA qualification.',
       impact:'Recovers 65–85% of peak market value instead of losing assets for free.',
       steps:['Flag all players expiring in next 18–24 months (see live radar below)','Open renewal talks before final 2 summer windows','Pre-identify replacement if renewal stalls by March']},
      {id:'sc-tr3',title:'Bloated squad with high-wage fringe players blocking incoming slots',sev:'Medium',
       diag:'Accumulated signings from previous managers sit on non-relegation/top-club wages that mid-table buyers cannot match.',
       kpi:'Squad size > 26 senior players · Minutes share of bottom 6 earners < 8%',
       short:'Use subsidized-wage loans with conditional obligations to buy (triggered by appearances or survival), or mutual partial-settlement buyouts that clear 100% of future amortization/wage drag.',
       long:'Cap senior squad size at 23 + 3 academy slots and standardize 20–30% automatic wage drops if European qualification is missed.',
       impact:'Frees €15–35m in annual wage room and restores dressing-room morale.',
       steps:['Classify fringe players into Loan-to-Buy vs Buyout tiers','Offer 30–40% wage contribution for 12-month showcase loan','Reserve slots #24–26 exclusively for U21 homegrown talent']}
    ],
    funds:[
      {id:'sc-f1',title:'Breaching UEFA Squad Cost Ratio (>70%) or Premier League PSR loss limit',sev:'Critical',
       diag:'Heavy multi-year transfer amortization plus rigid fixed wages outpaces commercial and broadcast revenue, risking points deductions or UEFA squad-size restrictions.',
       kpi:'(Wages + Amortization + Agent Fees) / Revenue > 70% · 3-yr PSR loss > £105m',
       short:'Prioritize pure-profit homegrown sales (100% immediate book profit vs amortized incoming fees), convert fixed salaries into UCL/bonus-heavy structures, and use loan-with-next-year-obligation to shift accounting recognition.',
       long:'Link squad-cost budget directly to a rolling 3-year conservative revenue forecast (excluding knockout-stage prize assumptions) and cap individual base wages at 12% of total payroll.',
       impact:'Restores compliance headroom of €25–50m within one accounting cycle.',
       steps:['Audit 3-year rolling profit/loss & amortization schedule before June 30','Shift new deals to 70% base + 30% appearance/qualification bonuses','Execute 1–2 high-margin academy or fully amortized sales if near threshold']},
      {id:'sc-f2',title:'Cash-flow crunch from overlapping transfer installment payables',sev:'High',
       diag:'Even a PSR-compliant club can run out of liquid cash when past 3-year transfer installments come due simultaneously before TV/UEFA prize payouts arrive.',
       kpi:'Net transfer payables due < 12m vs cash on hand · Receivable lag',
       short:'Factor incoming transfer receivables from creditworthy clubs via low-spread sports finance facilities, align new purchase installments with broadcast payout months (Aug/Jan), and renegotiate vendor payment schedules.',
       long:'Maintain an undrawn revolving credit facility equal to 15% of annual turnover and enforce a minimum 30% upfront cash ratio on outgoing player sales.',
       impact:'Eliminates emergency fire-sales and protects club credit rating.',
       steps:['Map 18-month monthly cash-in vs installment-out calendar','Match incoming sale payment dates to outgoing obligations','Keep revolving credit line strictly for timing gaps, not operating losses']},
      {id:'sc-f3',title:'Relegation or missed-Champions-League revenue cliff',sev:'High',
       diag:'Missing Europe or dropping a division cuts revenue by 35–65% overnight while fixed player contracts remain unchanged.',
       kpi:'Broadcast dependency > 55% of turnover · Contracts without drop clauses',
       short:'Activate automatic relegation/non-UCL wage reduction clauses (25–40%), trim non-core operational spend, and retain core high-upside assets while moving veteran high earners.',
       long:'Mandate tiered wage clauses in every contract and diversify matchday, stadium-event, and global digital sponsorship income.',
       impact:'Cuts post-shock operating deficit by 40–60%.',
       steps:['Insert tiered European/division wage bands in all renewals','Build dual-scenario budgets (Base vs Downside) every February','Diversify commercial & matchday non-football stadium revenue']}
    ],
    legal:[
      {id:'sc-l1',title:'FIFA RSTP Article 17 contract disputes, solidarity & training compensation claims',sev:'High',
       diag:'Unilateral contract terminations without just cause, missed solidarity payments (5% of international fees), or unpaid training compensation trigger FIFA DRC transfer bans.',
       kpi:'Overdue payables > 30 days · Unsettled solidarity claims in FIFA Clearing House',
       short:'Audit FIFA Clearing House electronic player passports (EPP) immediately upon every international transfer, escrow the 5% solidarity deduction from the gross fee, and document all formal notices in writing.',
       long:'Establish a dedicated football-law compliance desk reviewing every RSTP clause, release-clause tax wording, and agent fee cap before signing.',
       impact:'Prevents 3-window registration bans and costly CAS legal fees.',
       steps:['Withhold 5% solidarity automatically on all international fees','Verify EPP accuracy in FIFA Clearing House within deadline','Maintain zero overdue payables >30 days to players or clubs']},
      {id:'sc-l2',title:'Work permit (GBE), non-EU quota & squad registration eligibility blocks',sev:'High',
       diag:'Signing a foreign talent who fails England’s GBE points threshold or exceeds Spain/Italy’s non-EU slots leaves an expensive asset unable to play.',
       kpi:'GBE points < 15 · Non-EU slots full · Homegrown quota shortfall',
       short:'Run GBE/ESC (Elite Significant Contribution) points simulation BEFORE bid submission; verify dual-citizenship/ancestry passport eligibility or pre-arrange an affiliate-club loan in a points-earning band league.',
       long:'Track UEFA List A homegrown quotas (4 club-trained + 4 association-trained) 2 seasons ahead in every recruitment meeting.',
       impact:'Eliminates wasted window slots and ineligible signings.',
       steps:['Score every overseas target on GBE/ESC before personal terms','Audit UEFA club-trained & non-EU slots prior to each window','Pre-clear visa & dual-nationality paperwork 30 days ahead']},
      {id:'sc-l3',title:'Multi-club ownership (UEFA Art. 5), anti-doping & betting integrity sanctions',sev:'Critical',
       diag:'Shared control over two clubs in the same UEFA competition, contaminated supplements, or player betting breaches lead to European expulsion or multi-month bans.',
       kpi:'Shared board/shareholding > 30% · Unbatch-tested supplements · Betting alerts',
       short:'Place overlapping club stakes into a UEFA-approved blind trust prior to the March deadline with zero shared executives/transfers; enforce Informed-Sport batch-tested supplements only and mandatory annual integrity briefings.',
       long:'Build an internal whistleblower channel, independent legal governance firewall, and pre-clearance for all player commercial/image-rights endorsements.',
       impact:'Protects European competition eligibility and prevents sudden star suspensions.',
       steps:['Separate boards, scouting databases & transfer pipes for sister clubs','Restrict squad strictly to batch-certified nutrition products','Run mandatory pre-season betting & anti-doping workshops']}
    ]
  },

  basketball:{
    label:'Basketball',
    governing:'NBA / FIBA / EuroLeague',
    kpis:[['Key tactical KPI','Net Rating & eFG%'],['Financial rule','NBA 1st/2nd Apron · Tax'],['Medical trigger','Back-to-back fatigue load']],
    injuries:[
      {id:'bk-i1',title:'Back-to-back schedule fatigue & soft-tissue/ankle injuries in star guards',sev:'Critical',
       diag:'82-game NBA or double-week EuroLeague travel compresses recovery below 24 hours, spiking landing-mechanics breakdown and non-contact calf/hamstring strains.',
       kpi:'Player load > 36 min/g over 5-game span · Def Rtg drops +6.5 on 2nd night of B2B',
       short:'Stagger star minutes into shorter 6–7 minute bursts, expand the rotation from 8 to 10 players on road back-to-backs, and comply with NBA Player Participation Policy by resting on lower-leverage non-national-TV spots.',
       long:'Deploy force-plate jump-asymmetry testing every morning, standardize sleep/circadian flight protocols, and carry a high-motor secondary ball-handler to cap primary usage below 30%.',
       impact:'Preserves playoff availability and cuts 4th-quarter shooting decay by 4–6%.',
       steps:['Cap star minutes to ≤32 on back-to-backs','Run morning force-plate neuromuscular checks','Pre-script 10-man rotation splits for road trips']},
      {id:'bk-i2',title:'Loss of starting rim-protecting center (interior defense collapse)',sev:'High',
       diag:'Without an anchor big, opponents attack the paint at will, pushing opponent rim FG% above 70% and crushing defensive rebounding.',
       kpi:'Opponent rim FG% > 68% · Defensive Rebound % < 69%',
       short:'Pivot from drop coverage to an aggressive switch-everything or 2-3 zone scheme; send weak-side wings to gang-rebound and play 5-out pace-and-space offense to punish slow opposing bigs.',
       long:'Maintain a two-way G-League/developmental rim runner and acquire a switchable 6′9″ small-ball center for scheme versatility.',
       impact:'Keeps defensive rating within +2.5 pts/100 until the starter returns.',
       steps:['Switch from drop to aggressive peel-switching or 2-3 zone','Assign guards to crash defensive glass','Push transition pace to offset half-court size deficit']},
      {id:'bk-i3',title:'Recurring knee tendinopathy & load-management friction',sev:'Medium',
       diag:'High vertical jump counts in practice + games overload patellar tendons, causing chronic inflammation that flares in playoffs.',
       kpi:'Weekly jump count > threshold · Morning tendon pain score > 3/10',
       short:'Replace live full-court scrimmages with low-impact walk-throughs, film, and shooting-machine sessions; apply heavy isometric holds pre-game for analgesic tendon load.',
       long:'Periodize practice volume across the season (heavier Oct–Nov, tapered Feb–Apr) and integrate bio-mechanical landing retraining.',
       impact:'Maintains peak explosiveness into April–June postseason series.',
       steps:['Cut practice jump volume by 50% mid-season','Add pre-game isometric quad-loading protocol','Track jump load via wearable inertial sensors']}
    ],
    tactics:[
      {id:'bk-t1',title:'Stagnant pick-and-roll offense stalled by deep drop coverage',sev:'High',
       diag:'Defense drops the big to the paint and fights over screens, taking away rim drives and forcing contested mid-range pull-ups.',
       kpi:'Pick-and-roll PPP < 0.86 · Rim frequency < 28%',
       short:'Use Spain pick-and-roll (back-screen on the drop big), stretch the screener into pick-and-pop 3s, or teach the ball-handler to keep the defender in "jail" on his hip for floaters and pocket lob reads.',
       long:'Draft/acquire a shooting big (>36% 3PT) and drill short-roll 4-on-3 decision making daily.',
       impact:'Boosts PnR efficiency by +0.14 to +0.20 points per possession.',
       steps:['Install Spain PnR & double-drag screen actions','Pop the big above the break to pull drop rim protector out','Attack the drop big’s heels with snake dribbles']},
      {id:'bk-t2',title:'Getting hunted on switches & bleeding corner threes vs elite spacing',sev:'Critical',
       diag:'Opponents drag a weak perimeter defender into repeated screens until they get an iso mismatch or force help rotations that leave corners wide open.',
       kpi:'Corner 3PA allowed > 11/g · Iso PPP allowed > 1.05',
       short:'Deploy "scram switching" (immediately swap the weak defender out of the post before entry), use pre-switching off-ball, or show-and-recover hedge with low-man tag rotation.',
       long:'Prioritize wings with ≥6′10″ wingspan and lateral mobility in scouting so all 5 line-up spots survive 1-on-1 isolation.',
       impact:'Cuts opponent corner-3 looks by 30% and slows opposing star iso rhythm.',
       steps:['Coach automatic pre-switches before the ball screen arrives','Install scram-switch calls when weak guard is sealed','Close out under control to force contested pull-up 2s']},
      {id:'bk-t3',title:'Breaking a 2-3 / 3-2 zone defense & late-clock crunch-time stalls',sev:'High',
       diag:'Perimeter passing around the arc without paint touches lets the zone stay intact until the shot clock hits 4 seconds.',
       kpi:'Zone offense PPP < 0.90 · Turnover rate vs zone > 16%',
       short:'Flash a playmaking big to the free-throw nail (high post) to collapse the zone middle, overload one side with corner + wing + dunker-spot cutter, and attack in early transition before the zone sets.',
       long:'Build a dedicated 6-play ATO (after-timeout) clutch package with multiple decoy actions and weak-side pin-downs.',
       impact:'Lifts half-court efficiency vs zone above 1.08 PPP.',
       steps:['Station best passer at the high-post nail','Split defenders with dribble penetration into gaps','Run quick baseline-runner cuts behind the bottom row']}
    ],
    transfers:[
      {id:'bk-tr1',title:'Navigating NBA Second Apron trade freezes & asset scarcity',sev:'Critical',
       diag:'Crossing the Second Apron bans salary aggregation in trades, removes the Taxpayer MLE, freezes a future 1st-round pick 7 years out, and blocks buyout signings.',
       kpi:'Payroll > 2nd Apron threshold · Tradable 1st-round picks = 0',
       short:'Execute multi-team deals before crossing the apron, sign high-upside minimum/two-way wings to multi-year team-option deals, and convert expiring contracts into movable mid-tier salary slots ($12–20m).',
       long:'Keep draft capital staggered (respecting the Stepien Rule) and develop internal rookie-scale rotation contributors to replace $15m veterans.',
       impact:'Maintains roster-building flexibility without sacrificing title contention.',
       steps:['Model 3-year apron trajectory before every extension','Never let tradable mid-tier salaries expire without replacement','Maximize 2-way & 2nd-round draft-and-stash pipeline']},
      {id:'bk-tr2',title:'3-and-D wing scarcity & overpaying one-dimensional specialists',sev:'High',
       diag:'Playoff teams hunt one-way scorers off the floor, driving bidding wars for proven two-way wings.',
       kpi:'Playoff On/Off net rating swing · Corner 3% < 35% on high-defense wings',
       short:'Target undervalued defensive athletes with fixable shooting mechanics (75%+ FT% indicator) or EuroLeague/NBL two-way wings ready for immediate physicality.',
       long:'Invest in a dedicated shooting biomechanics coach to turn 32% corner shooters into 38% playoff spacers internally.',
       impact:'Generates $10–18m/year in surplus player value per developed wing.',
       steps:['Filter draft/FA targets by FT% + wingspan + defensive stocks','Scout EuroLeague/NBL wings with low FIBA buyout clauses','Pair shooting development with simplified corner-role spacing']},
      {id:'bk-tr3',title:'FIBA / EuroLeague mid-season roster imbalance & import limits',sev:'Medium',
       diag:'Domestic leagues restrict non-EU/American spots differently than EuroLeague, forcing awkward dual-roster juggling.',
       kpi:'Domestic-eligible minutes shortage · Late-window buyout cost',
       short:'Prioritize dual-passport / Cotonou-agreement players who count as domestic in Spain/Italy/France, and use short-term 2-month injury-cover deals with season options.',
       long:'Lock top domestic national-team cores to 3-year contracts early in spring before rivals bid.',
       impact:'Eliminates domestic-league fatigue and registration headaches.',
       steps:['Map domestic vs EuroLeague passport quotas before August','Lock homegrown core early on multi-year deals','Use 60-day tryout/injury-cover clauses for mid-season additions']}
    ],
    funds:[
      {id:'bk-f1',title:'Repeater luxury tax spiral destroying franchise margins',sev:'Critical',
       diag:'Paying luxury tax in 3 of 4 seasons triggers punitive repeater multipliers ($4.25–$6.75+ per dollar over), turning a $20m overage into a $100m+ tax bill.',
       kpi:'Tax years in last 4 ≥ 3 · Total tax + payroll > $300m',
       short:'Execute a strategic "reset year" below the tax line using non-guaranteed contracts and cash/2nd-round dump trades to reset the repeater clock.',
       long:'Time rookie-scale extensions to bridge peak contention windows and avoid dead-money stretch provisions that linger across 3–5 years.',
       impact:'Saves $60–120m in tax penalties over a 3-year cycle.',
       steps:['Audit repeater-tax clock 2 seasons in advance','Keep 1–2 non-guaranteed contracts for deadline flexibility','Avoid multi-year stretch dead cap unless resetting the clock']},
      {id:'bk-f2',title:'EuroLeague / European club structural deficit & sponsor volatility',sev:'High',
       diag:'European basketball TV/prize payouts rarely cover €20–35m budgets, leaving clubs exposed to a single owner or title-sponsor exit.',
       kpi:'Sponsor concentration > 45% · Arena utilization < 75%',
       short:'Introduce dynamic ticket pricing, VIP courtside hospitality tiers, and year-round multi-event arena partnerships; adopt EuroLeague Financial Fair Play shareholder-contribution caps.',
       long:'Build youth-academy buyout pipelines to NBA/NCAA (capturing FIBA/NBA transfer buyout fees up to $850k+ per prospect) and expand digital membership subscriptions.',
       impact:'Narrows operating deficit by 20–35% and reduces single-patron risk.',
       steps:['Diversify sponsor tiers (naming rights + jersey + digital)','Monetize youth academy via structured NBA/pro buyouts','Optimize arena hospitality & season-ticket renewal packages']},
      {id:'bk-f3',title:'Bad max/supermax contract overhang limiting cap room',sev:'High',
       diag:'An aging or injured player on 30–35% of the salary cap blocks signing complementary starters.',
       kpi:'Single-player cap share > 30% with negative On/Off net rating',
       short:'Rehab trade value via featured showcase role, split the contract into 2 smaller expiring deals with a rebuilding team (attaching protected draft capital), or use medical retirement exclusion if career-ending.',
       long:'Insert games-played / All-NBA / weight-and-conditioning incentives and partial guarantees in the final year of veteran deals.',
       impact:'Restores $25–40m in tradable or clean cap flexibility.',
       steps:['Avoid player options + trade kickers on aging extensions','Include partial guarantees on Year 4 of 30+ contracts','Target cap-space teams seeking draft picks to absorb bad money']}
    ],
    legal:[
      {id:'bk-l1',title:'NBA CBA tampering, cap circumvention & draft-pick forfeiture',sev:'High',
       diag:'Premature free-agency contact before moratorium opening or off-book side endorsement promises result in $100k–$10m fines, voided contracts, and lost draft picks.',
       kpi:'Pre-moratorium leak trails · Third-party sponsor ties to ownership',
       short:'Enforce strict communication blackouts prior to official league windows, archive all front-office messaging on compliant channels, and vet every player-sponsor deal for ownership independence.',
       long:'Run mandatory annual CBA compliance certification for all executives, coaches, and minority owners.',
       impact:'Eliminates forfeited picks and league investigation disruption.',
       steps:['Audit all communications prior to free-agency opening','Firewall team sponsors from player side-agreements','Route all agent inquiries through General Counsel']},
      {id:'bk-l2',title:'FIBA Letter of Clearance (LOC) & international buyout disputes',sev:'High',
       diag:'Clubs withholding a FIBA LOC over disputed buyout installments or unpaid salaries block a player from suiting up in another country.',
       kpi:'Pending BAT (Basketball Arbitral Tribunal) claims · Disputed buyout escrow',
       short:'Escrow disputed buyout sums with FIBA/BAT so a provisional LOC can be issued within 7 days; verify exact net-vs-gross tax language in international contracts.',
       long:'Use standardized FIBA BAT arbitration clauses and verify prior club compliance history before signing overseas players.',
       impact:'Clears player eligibility within 1–2 weeks instead of missing half a season.',
       steps:['Confirm LOC release terms & escrow path before announcement','Use BAT-compliant standard payment schedules','Clarify net vs gross tax obligations in writing']},
      {id:'bk-l3',title:'Anti-doping, conduct suspensions & NCAA/NIL eligibility conflicts',sev:'Medium',
       diag:'Banned substance positives (NBA/NBPA or WADA) or conduct-policy violations trigger 25-game to full-season unpaid suspensions and voided guarantees.',
       kpi:'Unapproved supplement usage · Conduct-clause triggers',
       short:'Mandate NSF Certified for Sport supplements only, implement rapid legal representation for NBPA/FIBA appeal timelines, and document NIL-to-pro compliance cleanly for draft entrants.',
       long:'Provide confidential mental-health, financial, and compliance counseling for all rookies and two-way players.',
       impact:'Protects player eligibility and prevents contract guarantee disputes.',
       steps:['Supply only NSF/WADA-cleared supplements','Run rookie compliance & media/conduct onboarding','Review contract default & morality clauses annually']}
    ]
  },

  tennis:{
    label:'Tennis',
    governing:'ATP / WTA / ITF / Grand Slams / ITIA',
    kpis:[['Key tactical KPI','1st Serve Won % & BP Saved'],['Financial rule','Self-funded tour burn rate'],['Medical trigger','Surface transition workload']],
    injuries:[
      {id:'tn-i1',title:'Serve shoulder (rotator cuff) & elbow overload across surface switches',sev:'Critical',
       diag:'Abrupt shifts from indoor hard → heavy wet clay → fast grass alter ball weight, bounce height, and deceleration torque on the serving arm.',
       kpi:'Weekly serve count > 600 · Serve velocity drop > 7 km/h late in sets',
       short:'Drop practice serve volume by 40% during the 10-day surface transition window, rely on higher-margin kick/slice placement (68%+ 1st serves in) over max-velocity flat bombs, and use lower-tension multifilament/hybrid string setups.',
       long:'Adopt 3D kinematic serve analysis to fix elbow-drop / kinetic-chain leaks and build posterior-shoulder eccentric endurance year-round.',
       impact:'Cuts rotator-cuff/tennis-elbow flare-ups by 35–50% while maintaining hold %.',
       steps:['Cap serve practice count during surface transition weeks','Test softer string tension (-1.5 to -2 kg) on heavy clay balls','Schedule 10-minute scapular & forearm pre-hab daily']},
      {id:'tn-i2',title:'Abdominal / groin strain mid-tournament during best-of-5 Slams',sev:'Critical',
       diag:'Explosive trunk rotation on high-toss serves + sliding on hard courts causes Grade 1–2 abdominal or adductor tears that ruin serve mechanics.',
       kpi:'Toss arch pain · 2nd serve speed drop > 15 km/h',
       short:'Flatten ball toss slightly forward to reduce lumbar hyperextension, switch to slice-dominant wide/body serves, shorten points via aggressive return-and-rush tactics, and consult tournament physio immediately for ultrasound grading.',
       long:'Withdraw early from non-mandatory 250/500 events before risking a Grade 3 tear (8–12 weeks out); build anti-rotation core strength off-season.',
       impact:'Prevents turning a 10-day strain into a 3-month layoff.',
       steps:['Get immediate diagnostic ultrasound before playing through pain','Adjust serve toss height & use body-slice serves','Shorten rallies with aggressive +1 forehands & drop shots']},
      {id:'tn-i3',title:'Ranking collapse during a 6+ month injury layoff',sev:'High',
       diag:'Rolling 52-week ranking points vanish during surgery/rehab, forcing players back into Challenger qualifying draws on return.',
       kpi:'Absence ≥ 6 consecutive months · Rolling points drop > 60%',
       short:'File for ATP/WTA Protected/Special Ranking (available after 6+ months out, usable for up to 9–12 tournaments including 2 Slams) and enter lower-stress 250/Challenger tune-ups first so protected entries aren’t wasted while rusty.',
       long:'Use the rehab window to overhaul a technical weakness (e.g., 2nd serve or backhand slice) and rebuild aerobic base.',
       impact:'Preserves main-draw Grand Slam/Masters entry & $200k–$500k+ in comeback prize money.',
       steps:['Submit medical documentation for Protected Ranking on time','Play 2–3 Challenger/ITF matches before spending protected entries','Reserve protected entries for Grand Slams & Masters 1000s']}
    ],
    tactics:[
      {id:'tn-t1',title:'Unable to break big servers (serve +1 dominance on fast courts)',sev:'High',
       diag:'Standing close to the baseline against 215+ km/h serves yields hurried blocks and short balls that get crushed on the very next forehand.',
       kpi:'Return games won < 14% · Return-in-play % < 62%',
       short:'Drop return position 2–3 meters deeper to buy reaction time, aim deep middle-third returns to eliminate opponent angles (nullifying the +1 forehand), and mix in an occasional chip-and-charge or Sabr-style surprise on 2nd serves.',
       long:'Track opponent serve-pattern tendencies on 30-30 / Break Point (T vs Wide split) via charting software and drill split-step timing.',
       impact:'Lifts break-point generation by +1.5 to +2.5 chances per set.',
       steps:['Move return stance 2m back on 1st serves','Neutralize angles by driving returns deep through the center','Step inside the baseline aggressively on 2nd serves']},
      {id:'tn-t2',title:'Getting ground down by heavy-topspin baseline retrievers (especially on clay)',sev:'High',
       diag:'Trading high-bouncing cross-court rallies plays directly into the grinder’s strength until unforced errors pile up.',
       kpi:'Unforced errors > Winners by +10 · Rally length > 9 shots win % < 42%',
       short:'Take the ball early on the rise to rob time, break rhythm with low skidding backhand slices and well-disguised drop shots (pulling them forward off the back fence), and finish at net behind heavy inside-out approaches.',
       long:'Develop a reliable net-transition game and high-margin heavy-ball patience so you choose WHEN to pull the trigger rather than redlining.',
       impact:'Flips long-rally win rate by +12–18% and shortens matches.',
       steps:['Use low skidding slice to pull opponent below waist height','Deploy drop-shot + lob combo when opponent stands >3m behind baseline','Attack short mid-court balls and close at net']},
      {id:'tn-t3',title:'Second-serve vulnerability & double faults under break-point pressure',sev:'Critical',
       diag:'Decelerating the racquet head under nerves produces short 135 km/h sitters or double faults on the biggest points of the match.',
       kpi:'2nd serve points won < 46% · Double-fault rate > 7% on break points',
       short:'Commit to full racquet-head speed with heavy topspin/kick aimed at the opponent’s weaker wing (typically high backhand) or directly into the body to jam full swings.',
       long:'Implement pressure-scoring practice sets (starting every service game at 15-30) plus a fixed 15-second breathing/bounce reset routine between points.',
       impact:'Raises 2nd-serve hold rate by +6–9% and cuts clutch double faults in half.',
       steps:['Target body-jam serves on deuce/break points','Maintain identical toss height & acceleration on 1st and 2nd serves','Practice starting service games from 0-30 under fatigue']}
    ],
    transfers:[
      {id:'tn-tr1',title:'Hiring the right coach, physio & analytics team without burning budget',sev:'High',
       diag:'Solo players ranked #50–#200 cannot afford a full-time traveling entourage ($250k+/yr), yet traveling alone limits tactical adjustments and recovery.',
       kpi:'Team cost > 45% of gross prize money · 1st-round exit streak',
       short:'Use a hybrid model: hire a touring coach for 18–22 peak weeks (Slams + Masters), share a traveling physio/fitness trainer with 1–2 friendly tour peers, and use remote video/match-charting analytics between swings.',
       long:'Structure coaching deals with a modest base retainer plus performance % tiers (8–12% of prize money above breakeven) so incentives align.',
       impact:'Cuts annual team overhead by 35–45% while keeping elite technical input.',
       steps:['Negotiate base + prize-money performance split with coach','Co-share a touring physio during 6-week European/US swings','Use remote match-tagging analytics for opponent scouting']},
      {id:'tn-tr2',title:'Inefficient tournament scheduling (chasing points vs travel fatigue)',sev:'High',
       diag:'Overplaying 30+ weeks across continents leads to burnout and poor results at high-point Grand Slams and Masters 1000s.',
       kpi:'Tournaments/year > 28 · Points-per-tournament efficiency drop',
       short:'Build 3-to-4-week regional swing blocks followed by a mandatory 7–10 day training/recovery block; target weaker-field 250/Challenger weeks during Olympic/Davis Cup windows for high-ROI points.',
       long:'Model 52-week defending-point cliffs 6 months ahead so seeding cutoffs (Top 32 for Slams) are protected before major drops.',
       impact:'Increases points per event by 20–30% while lowering injury risk.',
       steps:['Map defending points 26 weeks ahead','Cap consecutive tournament weeks at 3–4 max','Target regional swings to minimize >6-hour time-zone shifts']},
      {id:'tn-tr3',title:'Doubles-partner pairing & Grand Slam wild-card strategy',sev:'Medium',
       diag:'Ad-hoc doubles pairings lack complementary return/volley sides and miss easy extra income + sharp net practice.',
       kpi:'Combined doubles ranking · Net-point conversion',
       short:'Pair a lefty/righty or big-server + elite-returner combo committed for full continental swings; cultivate national-federation reciprocal Slam wild-card relationships.',
       long:'Use doubles strategically during return-from-injury blocks to rebuild match-play reflexes and cash flow.',
       impact:'Adds $50k–$200k/year in supplementary prize money and sharpens singles net play.',
       steps:['Commit to 1 complementary partner per surface swing','Coordinate federation wild-card reciprocal windows early','Track doubles net/return metrics to feed singles development']}
    ],
    funds:[
      {id:'tn-f1',title:'Severe net-loss cash burn for players ranked #100–#300',sev:'Critical',
       diag:'Tennis players pay their own flights, hotels, coaching, stringing, and taxes; outside the Top 100, gross prize money often fails to cover $120k–$180k annual expenses.',
       kpi:'Net profit < $0 · Travel + team spend > $150k/yr',
       short:'Apply for ATP Baseline guaranteed minimum income program ($75k–$300k tiers) / WTA & Grand Slam player grants, play regional club-league matches (Bundesliga/French Interclubs) for guaranteed appearance fees, and leverage tournament hospitality.',
       long:'Pitch localized B2B corporate sponsors (watches, logistics, regional banks) offering hospitality/pro-am clinics rather than chasing overcrowded apparel deals.',
       impact:'Turns a −$40k deficit into breakeven/positive cash flow within one season.',
       steps:['Register for ATP Baseline / federation travel grants','Play 3–5 European club-league weekends for guaranteed fees','Build a 1-page corporate sponsorship deck with pro-am clinic perks']},
      {id:'tn-f2',title:'Multi-country prize-money tax withholding & residency leakage',sev:'High',
       diag:'Playing in 20+ jurisdictions triggers 20–45% source withholding taxes (US, UK, France, Australia) and double-taxation risk without proper treaty filings.',
       kpi:'Effective global tax drag > 38% · Unclaimed foreign tax credits',
       short:'Retain a cross-border sports tax specialist to file foreign-expense deductions (coaching, travel, gear) against US/UK/EU source income and claim bilateral tax-treaty credits promptly.',
       long:'Establish compliant primary tax residency early and separate prize-money earnings from global image-rights/endorsement licensing entities cleanly.',
       impact:'Recovers 8–15% of gross annual income legally.',
       steps:['Log every flight, hotel, stringing & coaching receipt by country','File US 1040-NR / UK FEU expense deductions annually','Audit residency day-count thresholds across jurisdictions']},
      {id:'tn-f3',title:'Under-monetized equipment, apparel & exhibition appearance deals',sev:'Medium',
       diag:'Players sign rigid low-base apparel contracts without ranking-bonus escalators or exhibition flexibility.',
       kpi:'Off-court income < 15% of total revenue for Top-50 player',
       short:'Split racquet, apparel, shoe, and sleeve-patch rights separately to maximize total sponsor value; include automatic Top-50 / Top-20 / Slam-QF bonus escalators.',
       long:'Build direct-to-fan digital content & off-season exhibition bookings in emerging markets (Middle East, Asia, LatAm).',
       impact:'Doubles off-court commercial revenue on breakout seasons.',
       steps:['Unbundle sleeve/hat patch rights from main apparel deal','Add ranking & Slam-round bonus escalators to every renewal','Book 1–2 high-fee off-season exhibitions without cutting prep']}
    ],
    legal:[
      {id:'tn-l1',title:'ITIA Anti-Doping (TADP) contamination & Whereabouts strikes',sev:'Critical',
       diag:'3 Whereabouts filing failures/missed tests in 12 months trigger an automatic 1–2 year ban; trace topical/meat contamination can result in provisional suspensions.',
       kpi:'Whereabouts strikes ≥ 1 · Unverified supplements or physio creams',
       short:'Use automated daily calendar reminders for ADAMS 60-minute testing windows, require every physio/doctor to check WADA Global DRO before ANY cream/medication, and preserve sealed supplement samples + batch receipts.',
       long:'Retain an experienced CAS/ITIA sports lawyer immediately upon any Adverse Analytical Finding (AAF) to prove no-significant-fault swiftly.',
       impact:'Protects career eligibility and avoids catastrophic 12–24 month suspensions.',
       steps:['Set dual-person ADAMS Whereabouts verification (player + agent)','Require Global DRO check on every prescription/topical cream','Keep batch numbers & sealed twin samples of all supplements']},
      {id:'tn-l2',title:'TACP match-fixing / betting-integrity approaches & sponsor violations',sev:'Critical',
       diag:'Under the Tennis Anti-Corruption Program, even failing to report a suspicious DM/approach or taking a prohibited betting-brand sponsor triggers multi-year bans.',
       kpi:'Unreported betting approaches · Gambling-site logo conflicts',
       short:'Report EVERY suspicious message or bribe approach to the ITIA confidentially within 24 hours; screen all sponsors against ATP/WTA/ITF betting-logo rules before wearing.',
       long:'Complete annual TIU/ITIA integrity e-learning for the player AND every accredited team member (coaches, family, hitting partners).',
       impact:'Zero risk of "failure to report" technical bans.',
       steps:['Screenshot & report any suspicious approach to ITIA immediately','Never share injury/line-up inside info outside inner circle','Clear all patch sponsors against tour gambling rules']},
      {id:'tn-l3',title:'Mandatory-event withdrawal fines, medical audits & visa denials',sev:'High',
       diag:'Late withdrawals from mandatory Masters 1000 / WTA 1000 events incur 0-point penalties and steep fines; complex Schengen/US/UK visas cause missed draws.',
       kpi:'Late withdrawals > 2/yr · Visa lead time < 30 days',
       short:'Fulfill on-site promotional obligations when injured to waive 0-point/fine penalties where rules permit; maintain 2 passports (where legally allowed) and submit US P-1 / Schengen multi-entry visas 90 days ahead.',
       long:'Use a specialized tour visa agency to track 90/180-day Schengen day limits across the European clay/grass/indoor seasons.',
       impact:'Prevents missed Slams/Masters and $20k–$100k+ in avoidable tour fines.',
       steps:['Track Schengen 90/180-day counter continuously','Submit US/UK/Australia athlete visas 90+ days early','Follow exact tour medical-withdrawal & promo-waiver rules']}
    ]
  },

  hockey:{
    label:'Ice Hockey',
    governing:'NHL / IIHF / KHL / European Leagues',
    kpis:[['Key tactical KPI','xGF% & High-Danger Chances'],['Financial rule','Hard Salary Cap + LTIR'],['Medical trigger','Concussion & goalie workload']],
    injuries:[
      {id:'hk-i1',title:'Concussion protocol & head-trauma recovery management',sev:'Critical',
       diag:'High-speed board hits and open-ice collisions cause concussions; rushing a skater back before full symptom resolution dramatically spikes repeat-concussion severity.',
       kpi:'Post-hit vestibular/ocular test fail · Recovery setback on exertion',
       short:'Enforce immediate Quiet Room evaluation + 6-stage graduated return-to-play (symptom-free rest → aerobic → non-contact jersey → full contact), zero shortcuts regardless of playoff stakes.',
       long:'Adopt impact-absorbing curved boards/glass in training facilities, neck-strength conditioning, and baseline ImPACT neurocognitive testing every September.',
       impact:'Protects long-term player health and prevents season-ending post-concussion syndrome.',
       steps:['Enforce strict 6-stage concussion return protocol','Run preseason cognitive & vestibular baselines','Use non-contact practice jersey until full medical clearance']},
      {id:'hk-i2',title:'Starting goaltender groin/hip overload (>60 games/season)',sev:'High',
       diag:'Butterfly mechanics put extreme torque on hips and adductors; starting 60+ games collapses late-season save % (especially in playoff rounds 2–4).',
       kpi:'Starter workload > 58 starts · High-danger SV% drops below .810 in March',
       short:'Adopt a 1A/1B tandem split (48–52 starts for #1, 30–34 for #2), avoid playing the starter on both halves of back-to-backs, and cut full-practice shot volume by 30% on travel weeks.',
       long:'Invest in a high-floor backup ($2–3.5m) rather than overpaying a $10m starter with a weak #2, and implement hip-mobility/groin pre-hab daily.',
       impact:'Lifts playoff save percentage by +.012 to +.018 (~10–14 goals saved).',
       steps:['Cap #1 goalie to ≤52 regular-season starts','Never start #1 on both nights of a back-to-back','Reduce practice shot count during 4-games-in-6-nights stretches']},
      {id:'hk-i3',title:'Top-pair defenseman injury & LTIR cap-relief navigation',sev:'High',
       diag:'Losing a 24-minute #1 defenseman exposes bottom-pair skaters to elite opposing lines and wrecks breakout exits.',
       kpi:'Zone-exit control % drops > 10% · xGA/60 spikes > +0.55',
       short:'Redistribute tough defensive-zone faceoffs across a shutdown forward line + committee of 2nd-pair defensemen; place the injured player on LTIR (if out ≥10 games & 24 days) to unlock cap-relief recall/trade space.',
       long:'Carry 7 NHL-ready defensemen (including 1 versatile left/right shot) and keep AHL call-ups playing the identical breakout system.',
       impact:'Prevents 10-game losing skids while preserving cap compliance.',
       steps:['Verify LTIR eligibility (10 games / 24 days) immediately','Shift defensive-zone starts to top two-way center line','Elevate puck-moving D from AHL running same system']}
    ],
    tactics:[
      {id:'hk-t1',title:'Stagnant Power Play (<16% conversion) & predictable perimeter shooting',sev:'High',
       diag:'Static umbrella passing along the blue line lets penalty killers stay inside shooting lanes and block shots easily without goalie lateral movement.',
       kpi:'PP% < 16% · Cross-seam "royal road" passes < 1.5 per 2-min PP',
       short:'Switch to a dynamic 1-3-1 setup with an active bumper player in the high slot + goal-line facilitator; use drop-pass zone entries to carry in with speed and force east-west royal-road seams before shooting.',
       long:'Run two distinct PP units (60/40 split) with handedness-matched one-timer flanks and film-study opposing PK diamond vs box triggers weekly.',
       impact:'Raises PP conversion by +5% to +8% (+15–22 goals over 82 games).',
       steps:['Install 1-3-1 with active high-slot bumper & net-front screen','Use slingshot drop-pass to enter zone with speed','Prioritize east-west seam passes over low-percentage point shots']},
      {id:'hk-t2',title:'Stuck against a Neutral-Zone 1-3-1 / 1-2-2 Trap',sev:'High',
       diag:'Forcing slow individual carries straight into 3 defenders at the red line causes endless neutral-zone turnovers and counter-rushes.',
       kpi:'Controlled zone-entry % < 42% · Neutral-zone giveaways > 8/game',
       short:'Use stretch-pass/weak-side hinge switches to flip the ice before the trap shifts, or execute hard cross-corner rim dumps with an F1/F2 speed-advantage forecheck to retrieve behind their defense.',
       long:'Coach 5-man synchronized exit speed (short middle support passes) so forwards hit the blue line with +10 km/h speed differential.',
       impact:'Increases offensive-zone possession time by 20–30%.',
       steps:['Use D-to-D hinge switches to attack the weak-side wall','Dump hard to weak-side corner when trap holds blue line','Send F1/F2 at full speed to punish D retrievals']},
      {id:'hk-t3',title:'Conceding high-danger slot chances & goalie screen tips',sev:'Critical',
       diag:'Defensemen chase puck carriers behind the net simultaneously, leaving the low slot and backdoor post completely unmarked.',
       kpi:'High-Danger Chances Against > 12/60 · Slot shot share > 35%',
       short:'Enforce box+1 or tight-house defensive-zone coverage: weak-side D stays welded to the net front clearing sticks, center owns the low slot, and wingers seal the half-wall.',
       long:'Pair a puck-moving D with a stay-at-home box-out partner and review every slot-breakdown clip within 24 hours.',
       impact:'Cuts expected goals against by 0.35–0.50 per 60 minutes.',
       steps:['Keep weak-side D strictly at the net front (no chasing behind net)','Assign center to protect the low-slot danger area','Tie up sticks before shots arrive from the point']}
    ],
    transfers:[
      {id:'hk-tr1',title:'Trade-deadline rental overpays vs term-controlled upgrades',sev:'High',
       diag:'Mortgaging 1st-round picks for pending-UFA rentals who walk in July empties the prospect pool when a team isn’t a true top-4 Cup contender.',
       kpi:'Draft capital in next 3 years · Playoff win probability lift per 1st-rounder',
       short:'Use double salary retention (via a 3rd-party cap-broker team retaining up to 50% twice → 25% cap hit!) to add high-impact depth without moving core young assets; prioritize players with 1–2 years of term.',
       long:'Sell pending UFAs early if playoff odds drop below 25% by mid-February rather than chasing a low-seed 1st-round exit.',
       impact:'Preserves 5-year contention window while adding deadline punch.',
       steps:['Audit true Cup odds before trading any 1st-round pick','Use 3-team double-retention structures for cap-tight adds','Target RFA / term-controlled middle-six upgrades']},
      {id:'hk-tr2',title:'Maximizing the Entry-Level Contract (ELC) championship window',sev:'High',
       diag:'Teams waste cheap 3-year ELC years of star rookies by surrounding them with bloated veteran contracts before they hit $9m+ second deals.',
       kpi:'Surplus value from ELC players · Cap space during ELC years 2–3',
       short:'Align aggressive roster upgrades to Years 2–3 of core ELCs, use ELC slide rules (playing <10 NHL games for 18–19yo prospects) to delay burning a contract year when rebuilding.',
       long:'Lock franchise cores to 8-year max extensions immediately after ELC before cap inflation pushes market rates 20% higher.',
       impact:'Unlocks $12–20m in surplus roster talent during peak Cup runs.',
       steps:['Manage 9-game ELC slide thresholds for 18/19yo prospects','Time veteran add-ons to match ELC surplus years','Sign core stars to 8-year deals early in cap-rise cycles']},
      {id:'hk-tr3',title:'Waiver-wire asset loss & AHL/NHL depth management',sev:'Medium',
       diag:'Putting waiver-eligible young players through waivers during roster crunches loses developing assets for nothing.',
       kpi:'Waiver-eligible roster bubble players · 23-man limit',
       short:'Move waiver-exempt players on paper transactions during off-days to accrue cap space, trade surplus bubble players for 4th/5th-round picks before October cutdown day.',
       long:'Stagger contract expiry and waiver-exemption timelines across draft classes.',
       impact:'Retains organizational depth and recovers draft capital.',
       steps:['Audit waiver-exemption status every August','Trade surplus bubble players prior to final camp cuts','Use paper-assignable exempt prospects for cap accrual']}
    ],
    funds:[
      {id:'hk-f1',title:'Hard salary cap crunch & daily cap-space accrual mechanics',sev:'Critical',
       diag:'Operating in LTIR from Day 1 prevents accruing daily cap space across the 192-day season, eliminating deadline buying power.',
       kpi:'Daily accrued cap space = $0 · LTIR pool dependency',
       short:'Start the season cap-compliant WITHOUT using LTIR if possible (running a 21-man roster instead of 23), accruing daily space that magnifies ~4.5× by the March trade deadline.',
       long:'Avoid overage-inducing Entry-Level / 35+ performance bonuses unless you carry a $2m buffer, since bonus overages penalize next year’s cap.',
       impact:'Turns $1.2m of opening-night cap space into ~$5.4m of deadline cap hit.',
       steps:['Carry a 20–21 man roster on non-road stretches to bank daily cap','Avoid unnecessary Day-1 LTIR if within $1m of ceiling','Track rookie/35+ performance bonus overage exposure']},
      {id:'hk-f2',title:'Dead-cap buyout traps & NMC/NTC contract immobility',sev:'High',
       diag:'Handing out full No-Movement Clauses (NMCs) to 30+ veterans leaves teams stuck with 2× length dead-cap buyouts when play declines.',
       kpi:'Dead cap > $4m · Players on full NMC over age 32',
       short:'Use Modified No-Trade Clauses (10–15 team no-trade lists) instead of full NMCs, front-load signing bonuses sparingly (since signing bonuses aren’t buyout-reduced!), and explore cap-dump swaps with rebuilding teams.',
       long:'Cap term at 4–5 years for players signing past age 29, paying slightly higher AAV instead of toxic Years 6–7.',
       impact:'Avoids $3–6m/year of dead cap stretching 6+ seasons.',
       steps:['Replace full NMCs with 10-team M-NTCs on veteran deals','Keep Year 4–6 salaries base-heavy (not signing-bonus heavy)','Pay higher short-term AAV rather than adding Years 6–7']},
      {id:'hk-f3',title:'European hockey (SHL/Liiga/Extraliga/DEL) arena & TV revenue limits',sev:'Medium',
       diag:'Smaller domestic broadcast deals make clubs reliant on ticket sales, local sponsors, and NHL development transfer fees.',
       kpi:'Gate-revenue share > 45% · NHL development fee pipeline',
       short:'Develop draft-eligible U20 talent to capture IIHF/NHL transfer-agreement development fees ($285k+ per drafted/signed player), optimize arena F&B/VIP suites, and run flexible 1+1 import deals.',
       long:'Invest in academy coaching & skating analytics to become a premier European stepping stone to the NHL.',
       impact:'Adds €500k–€1.2m/yr in recurring non-gate revenue.',
       steps:['Build U18/U20 NHL-draft development pipeline','Maximize gameday hospitality & corporate box packages','Align import contracts with domestic playoff bonuses']}
    ],
    legal:[
      {id:'hk-l1',title:'NHL/NHLPA CBA grievances, salary arbitration & contract termination',sev:'High',
       diag:'Improper material-breach terminations or messy RFA salary arbitration hearings damage player relationships and trigger NHLPA grievances.',
       kpi:'Pending RFA arbitration filings · Disputed termination clauses',
       short:'Settle RFA arbitration cases 48 hours before the hearing to avoid adversarial testimony; document every off-ice conduct/medical breach meticulously with league counsel before attempting termination.',
       long:'Maintain clean medical-clearance sign-offs and clear offseason training expectations inside CBA boundaries.',
       impact:'Preserves locker-room trust and avoids dead-cap grievance settlements.',
       steps:['Submit qualifying offers strictly before June 30 deadline','Negotiate bridge/long-term RFA deals before arbitration room','Clear any contract-termination step with NHL Central Registry']},
      {id:'hk-l2',title:'DoPS supplemental discipline, playoff suspensions & appeal strategy',sev:'High',
       diag:'Reckless head hits or boarding majors draw multi-game suspensions and repeat-offender fines (calculated on salary/82 rather than days).',
       kpi:'Repeat-offender status (within 18 months) · Major penalties',
       short:'Prepare clean multi-angle video evidence & comparable-precedent clips for Department of Player Safety hearings; escalate ≥6-game bans to Commissioner / Neutral Arbitrator appeal where warranted.',
       long:'Coach stick discipline & shoulder-height body checks in camp, especially for players inside an 18-month repeat-offender window.',
       impact:'Reduces suspension length and prevents losing key physical players in playoffs.',
       steps:['Maintain video archive of comparable DoPS precedents','Flag players within 18-month repeat-offender window','Coach controlled body-check angle along the boards']},
      {id:'hk-l3',title:'Cross-border P-1A work visas, IIHF/KHL transfer disputes & escrow tax',sev:'Medium',
       diag:'Moving players between US, Canada, and Europe triggers visa delays, international transfer-card disputes, and complex jock-tax filings across 25+ states/provinces.',
       kpi:'Visa processing > 14 days · Missing IIHF International Transfer Card',
       short:'Initiate P-1A / Canadian work-permit filings immediately at draft/signing, confirm valid IIHF transfer release before playing European signees, and provide players with cross-border tax advisors.',
       long:'Audit KHL/non-transfer-agreement contract termination proofs independently before registering players.',
       impact:'Zero missed games from immigration or IIHF eligibility holds.',
       steps:['Start P-1A / work-permit paperwork immediately upon signing','Verify IIHF International Transfer Card status','Provide multi-state/provincial jock-tax advisory']}
    ]
  },

  volleyball:{
    label:'Volleyball',
    governing:'FIVB / CEV / National Federations',
    kpis:[['Key tactical KPI','Sideout % & Attack Efficiency'],['Financial rule','Sponsor & import-cap budgets'],['Medical trigger','Weekly jump-count load']],
    injuries:[
      {id:'vb-i1',title:'Jumper’s knee (patellar tendinopathy) in opposite & outside hitters',sev:'Critical',
       diag:'Pin hitters perform 120–180 maximal approach jumps per match plus daily practices, causing chronic tendon degeneration mid-season.',
       kpi:'Weekly maximal jumps > 650 · Attack vertical drop > 4 cm',
       short:'Cap practice jump counts using wearable jump trackers (VERT), shift hitter reps to standing down-ball / ball-control drills between matches, and prescribe heavy slow-resistance (HSR) / isometric leg-extension loading.',
       long:'Optimize landing biomechanics (hip-hinge absorption over stiff-knee landing) and rotate opposite/outside subs in non-decisive league sets.',
       impact:'Cuts mid-season tendon shutdowns by 40% and preserves 5th-set vertical reach.',
       steps:['Track daily jump count for all pin hitters & middles','Replace unnecessary practice hitting with tactical walk-throughs','Add pre-match isometric patellar loading']},
      {id:'vb-i2',title:'Ankle sprains from center-line net landings & setter availability crisis',sev:'Critical',
       diag:'Landing on an opponent’s foot under the net is the #1 acute injury in volleyball; losing the starting setter disrupts every offensive tempo.',
       kpi:'Center-line encroachment incidents · Backup setter sync efficiency',
       short:'Mandate rigid/semi-rigid ankle braces for all middles and pin hitters during matches and live blocking; give the backup setter 25% of weekly live-scrimmage reps with starting middles so quick-tempo timing stays sharp.',
       long:'Drill vertical jump-and-land control (avoiding broad-jump drift under the net) and institute 6-week proprioceptive balance rehab post-sprain.',
       impact:'Reduces acute ankle-sprain severity by 50–60% and prevents offense collapse.',
       steps:['Require protective ankle braces for net players','Give backup setter 25% of weekly first-team reps','Coach strict vertical blocking take-off/landing']},
      {id:'vb-i3',title:'Attacking shoulder impingement from high-volume out-of-system swings',sev:'High',
       diag:'Repeatedly swinging off-balance at tight/trapped high balls behind the head shreds the supraspinatus and labrum.',
       kpi:'Out-of-system set ratio > 35% · Shoulder soreness score > 4/10',
       short:'Improve serve-receive & transition setting placement (1.5m off the net on high balls so hitters stay behind the ball), teach smart off-speed tool/wipe shots instead of 100% power into triple blocks.',
       long:'Run 15-minute bands/external-rotation shoulder pre-hab before every session and review hitting arm-swing mechanics on video.',
       impact:'Extends hitter longevity and lowers hitting errors on bad passes.',
       steps:['Push out-of-system high sets 1.5m off the net','Coach high-hands block-tooling on tight balls','Enforce mandatory pre-session rotator cuff activation']}
    ],
    tactics:[
      {id:'vb-t1',title:'Broken serve-receive (Sideout % < 58%) conceding long service runs',sev:'Critical',
       diag:'Jump-float and heavy topspin servers target seams between passers or isolate an offensive outside hitter, preventing middle-quick attacks.',
       kpi:'Perfect-pass % < 28% · Conceded 3+ point service runs > 2/set',
       short:'Shift passer alignment to hide the targeted hitter (2.5-passer formation with libero taking 45% of court), define strict left-seam ownership, and call timeout immediately after 2 consecutive reception errors.',
       long:'Introduce a defensive-specialist (DS) double-sub for back-row passing stability and dedicate 30% of practice to live jump-float velocity recognition.',
       impact:'Lifts Sideout % by +6% to +10% (worth ~3–4 points per set).',
       steps:['Expand libero zone to protect struggling outside hitter','Assign explicit seam ownership before every rotation','Use early timeout after 2 consecutive serve-receive breaks']},
      {id:'vb-t2',title:'Shut down by a dominant middle & disciplined double-block',sev:'High',
       diag:'Slow high sets to the pins give elite opposing middles time to close a tight 2-man roof on every swing.',
       kpi:'Stuffed-block rate > 14% · Middle attack share < 14%',
       short:'Accelerate pin-set tempo (shoot sets to pos 4), establish the middle quick ("1" & slide) early even on medium passes to freeze the opponent middle, and layer the back-row "pipe" (bic) directly behind the middle decoy.',
       long:'Train setter-hitter disguise (identical jump-set release point for quick, pipe, and pin) and use high-hands wipe/tip shots against tall blocks.',
       impact:'Creates 1-on-1 pin swings on >45% of in-system plays and jumps kill efficiency by +.080.',
       steps:['Run middle quick + pipe combo to freeze opponent middle','Speed up outside sets to beat block closure','Mix high-hands tooling & sharp cross-court cut shots']},
      {id:'vb-t3',title:'Predictable serving & weak block-defense coordination',sev:'High',
       diag:'Safe lollipop serves give opponents 70%+ in-system sideout rates; uncoordinated block gaps leave defenders guessing.',
       kpi:'Opponent perfect-pass % > 40% · Dig-to-kill conversion < 32%',
       short:'Target tactical serve zones (short zone 2/4 to pull middle-attackers/outside hitters out of approach rhythm, or seam between libero and OH); lock block-defense alignment (block takes sharp cross OR line, libero owns the opposite seam).',
       long:'Scout opponent setter tendencies by rotation (Rotation 1 vs Rotation 4) and pre-commit middle reads on predictable out-of-system sets.',
       impact:'Adds +2.5 to +4.0 break points per set.',
       steps:['Serve short to disrupt opposing primary hitter’s approach','Assign clear block-take vs dig-take lanes before every rally','Commit-block only on scouted high-frequency setter rotations']}
    ],
    transfers:[
      {id:'vb-tr1',title:'Optimizing foreign-player import quotas across domestic vs CEV cups',sev:'High',
       diag:'Top European/Asian leagues cap foreigners on court (often 2–4 imports), creating bottlenecks if all star positions are foreign.',
       kpi:'Domestic starter quality gap · Bench-locked foreign salary %',
       short:'Spend foreign slots on the highest-leverage point-scoring/running roles (Opposite hitter + Setter or dominant OH) while securing an elite domestic Libero and at least one domestic Middle Blocker.',
       long:'Scout dual-nationality players and sign top domestic national-team prospects to 2–3 year contracts before rival clubs bid.',
       impact:'Eliminates benching paid imports and maximizes on-court efficiency.',
       steps:['Fill Libero & 1 Middle slot with top domestic talent','Allocate import slots to Opposite / Primary OH / Setter','Align roster split for both domestic league & CEV Champions League']},
      {id:'vb-tr2',title:'Mid-season injury replacement ("medical joker") & transfer window deadlines',sev:'High',
       diag:'Losing a starting opposite or setter in January leaves a tiny window to find an available pro with clean FIVB ITC clearance.',
       kpi:'Window close date · Available free-agent/eliminated-club pool',
       short:'Maintain an active shortlist of players from leagues ending early (Asia/South America) or clubs eliminated from European cups; verify league medical-joker exception rules immediately.',
       long:'Build reciprocal short-term loan agreements with lower-tier clubs so emerging prospects stay match-sharp.',
       impact:'Cuts replacement onboarding from 4 weeks to <10 days.',
       steps:['Track Asian & South American league end-dates for spring adds','Verify national federation medical-joker rules','Keep 3 pre-scouted backup targets per key position']},
      {id:'vb-tr3',title:'National-team calendar burnout & late club preseason integration',sev:'Medium',
       diag:'VNL, Olympics, and World Championships run May–September, leaving star signings arriving 7 days before club season opens exhausted.',
       kpi:'Days between final national-team match & club opener < 14',
       short:'Grant a mandatory 10–14 day mental/physical decompression window before full club jump-load, integrate tactically via video packets sent during national-team break, and rotate heavily in October.',
       long:'Coordinate medical & jump-load data sharing directly with national-team physios.',
       impact:'Prevents November burnout and peaks team chemistry for March–May playoffs.',
       steps:['Send setter-tempo & system video playbook 2 weeks pre-arrival','Schedule 10-day progressive jump ramp-up in October','Share load metrics with national-team medical staff']}
    ],
    funds:[
      {id:'vb-f1',title:'Single-sponsor dependency & mid-season club liquidity shortfalls',sev:'Critical',
       diag:'Volleyball clubs rely heavily (60–80%) on 1–2 corporate or municipal sponsors; a delayed sponsor installment freezes player salaries and triggers FIVB sanctions.',
       kpi:'Top-sponsor share > 50% · Cash reserve < 2 months payroll',
       short:'Split sponsorship inventory into modular assets (jersey front/back, libero contrast jersey, LED court boards, floor decals, youth academy partner) and require front-loaded sponsor payment schedules aligned with payroll.',
       long:'Grow matchday family-entertainment attendance, youth-club membership fees, and regional business-club networking packages.',
       impact:'Eliminates mid-season payroll arrears and cuts single-sponsor risk by 40%.',
       steps:['Unbundle libero jersey & floor-decal sponsor rights','Schedule 50% of sponsor cash upfront before October','Build a 2-month payroll liquidity reserve']},
      {id:'vb-f2',title:'Continental cup (CEV / Club Worlds) travel deficits vs prize money',sev:'High',
       diag:'Away flights, hotels, and federation entry fees across Europe often exceed early-round CEV prize payouts.',
       kpi:'Continental travel cost > CEV round prize money',
       short:'Negotiate charter/airline sponsor partnerships, package fan-travel tours to offset hotel blocks, and market CEV home nights as premium showcase tickets.',
       long:'Budget continental campaigns conservatively assuming group-stage exit, treating knockout prize money strictly as bonus upside.',
       impact:'Turns continental participation from a €100k+ cash drain into breakeven/marketing ROI.',
       steps:['Pitch regional airline/travel agency as official mobility partner','Price CEV Champions League home nights as premium marquee events','Budget strictly on guaranteed group-stage payouts']},
      {id:'vb-f3',title:'Currency & net-salary tax exposure on international contracts',sev:'Medium',
       diag:'Signing foreign stars on "net EUR/USD" contracts shifts local currency devaluation and tax hikes entirely onto the club.',
       kpi:'FX exposure on foreign payroll · Gross-up tax surprises',
       short:'Hedge EUR/USD payroll commitments via forward contracts at season start, clarify exact housing/car/flight benefit caps in writing, and verify local sports tax exemptions.',
       long:'Standardize transparent gross-equivalent budget modeling before approving agent offers.',
       impact:'Prevents 10–20% unbudgeted payroll spikes mid-season.',
       steps:['Hedge foreign-currency payroll at August signing','Cap housing/flight/agent benefit allowances explicitly','Confirm tax-withholding rules with local sports accountant']}
    ],
    legal:[
      {id:'vb-l1',title:'FIVB International Transfer Certificate (ITC) blocks & unpaid-salary bans',sev:'Critical',
       diag:'Clubs with unpaid prior-season salaries get placed on the FIVB sanction list, blocking ALL incoming International Transfer Certificates until debts + interest are settled.',
       kpi:'Overdue player/agent invoices · Pending FIVB Financial Disputes case',
       short:'Pay or establish signed, FIVB-filed structured settlement schedules with former players BEFORE transfer windows open; initiate ITC requests in the FIVB VIS system 30 days ahead.',
       long:'Use standard FIVB-compliant contracts with clear payment dates, grace periods, and zero off-contract side letters.',
       impact:'Guarantees timely foreign-player clearance before Round 1.',
       steps:['Clear all prior-season player/agent balances before June','File ITC requests in FIVB VIS 30 days pre-debut','Use strictly written, FIVB-compliant payment schedules']},
      {id:'vb-l2',title:'FIVB sporting-nationality / federation-of-origin change restrictions',sev:'High',
       diag:'Strict FIVB rules (3-year residency + no prior senior national-team caps + federation approval + fees) block rapid naturalization shortcuts.',
       kpi:'Prior senior national caps · Residency years < 3',
       short:'Verify a player’s exact FIVB Federation of Origin (which can differ from passport citizenship!) BEFORE signing them as a domestic/non-foreign player.',
       long:'Confirm domestic-eligibility rules separately with BOTH the national league and FIVB, as club-league passport rules differ from national-team rules.',
       impact:'Prevents forfeits from fielding an ineligible foreign player.',
       steps:['Check official FIVB Federation of Origin in VIS database','Confirm domestic league vs FIVB nationality rules in writing','Never assume passport alone equals domestic league status']},
      {id:'vb-l3',title:'Club vs National Team mandatory release windows & WADA compliance',sev:'Medium',
       diag:'Conflicts over late-April playoff overlaps with national-team camps trigger FIVB fines; uncertified supplements risk WADA bans.',
       kpi:'Club final dates vs FIVB release window · Supplement clearance',
       short:'Confirm exact FIVB calendar release dates when scheduling league playoffs, maintain formal written medical reports for injured national-team call-ups, and supply only batch-tested supplements.',
       long:'Establish direct communication between club sporting director and national-team managers each February.',
       impact:'Avoids federation fines and protects player eligibility.',
       steps:['Check FIVB international release calendar in preseason','Document any medical release exemptions with imaging','Enforce WADA-cleared nutrition protocol across roster']}
    ]
  }
};

/* ---------- sport-specific SVG tactical diagrams ---------- */
function tacticBoard(sp){
  if(sp==='soccer')return `<svg class="tboard" viewBox="0 0 360 220" role="img" aria-label="Football 3-2-5 rest defense and half-space overload diagram">
    <rect width="360" height="220" rx="10" fill="#164e2e"/><g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"><rect x="10" y="10" width="340" height="200"/><line x1="180" y1="10" x2="180" y2="210"/><circle cx="180" cy="110" r="28"/><rect x="10" y="55" width="44" height="110"/><rect x="306" y="55" width="44" height="110"/></g>
    <rect x="210" y="34" width="90" height="44" rx="6" fill="#B5F83D" fill-opacity=".14" stroke="#B5F83D" stroke-dasharray="4 3"/>
    <text x="255" y="28" text-anchor="middle" fill="#B5F83D" font-size="9" font-weight="700" font-family="Inter,sans-serif">HALF-SPACE OVERLOAD</text>
    <rect x="112" y="52" width="60" height="116" rx="6" fill="#4dabf7" fill-opacity=".12" stroke="#4dabf7" stroke-dasharray="4 3"/>
    <text x="142" y="46" text-anchor="middle" fill="#4dabf7" font-size="9" font-weight="700" font-family="Inter,sans-serif">3-2 REST DEF</text>
    <path d="M235 60 Q268 52 292 84" fill="none" stroke="#B5F83D" stroke-width="2" marker-end="url(#arw)"/>
    <path d="M235 60 Q250 110 265 170" fill="none" stroke="#ffd43b" stroke-width="1.8" stroke-dasharray="4 3"/>
    <defs><marker id="arw" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#B5F83D"/></marker></defs>
    ${[[124,68,'CB'],[124,110,'CB'],[124,152,'FB'],[158,86,'DM'],[158,134,'DM'],[235,44,'RW'],[235,72,'#8'],[286,110,'ST'],[244,148,'#10'],[235,186,'LW']].map(([x,y,l])=>`<circle cx="${x}" cy="${y}" r="11" fill="#0B0F14" stroke="#B5F83D" stroke-width="2"/><text x="${x}" y="${y+3.5}" text-anchor="middle" fill="#F4F6F8" font-size="8" font-weight="700" font-family="JetBrains Mono,monospace">${l}</text>`).join('')}
  </svg>`;
  if(sp==='basketball')return `<svg class="tboard" viewBox="0 0 360 220" role="img" aria-label="Basketball Spain Pick and Roll vs Drop Coverage diagram">
    <rect width="360" height="220" rx="10" fill="#2c1f14"/><g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"><rect x="12" y="10" width="336" height="200"/><rect x="128" y="10" width="104" height="108"/><circle cx="180" cy="118" r="32"/><path d="M40 10 L40 90 A140 140 0 0 0 320 90 L320 10"/><circle cx="180" cy="30" r="7" stroke="#ff8a3d" stroke-width="2.2"/></g>
    <path d="M180 170 L180 124 L216 94" fill="none" stroke="#B5F83D" stroke-width="2.2" stroke-dasharray="5 3"/>
    <path d="M150 144 L172 62" fill="none" stroke="#ff8a3d" stroke-width="2.2"/>
    <path d="M180 94 L250 156" fill="none" stroke="#4dabf7" stroke-width="2" stroke-dasharray="3 3"/>
    <text x="180" y="202" text-anchor="middle" fill="#B5F83D" font-size="9.5" font-weight="700" font-family="Inter,sans-serif">SPAIN PnR · BACK-SCREEN ON DROP BIG + CORNER SPACING</text>
    ${[[180,170,'1'],[150,144,'5'],[180,94,'2'],[36,42,'3'],[324,42,'4']].map(([x,y,l])=>`<circle cx="${x}" cy="${y}" r="11" fill="#0B0F14" stroke="#ff8a3d" stroke-width="2"/><text x="${x}" y="${y+3.5}" text-anchor="middle" fill="#F4F6F8" font-size="9" font-weight="700" font-family="JetBrains Mono,monospace">${l}</text>`).join('')}
  </svg>`;
  if(sp==='tennis')return `<svg class="tboard" viewBox="0 0 360 220" role="img" aria-label="Tennis Serve +1 and deep-middle return neutralizer diagram">
    <rect width="360" height="220" rx="10" fill="#17385c"/><rect x="46" y="18" width="268" height="184" fill="#235789" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>
    <g fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.4"><line x1="46" y1="42" x2="314" y2="42"/><line x1="46" y1="178" x2="314" y2="178"/><line x1="180" y1="14" x2="180" y2="206" stroke-width="2.2"/><line x1="112" y1="42" x2="112" y2="178"/><line x1="248" y1="42" x2="248" y2="178"/><line x1="112" y1="110" x2="248" y2="110"/></g>
    <rect x="64" y="88" width="44" height="44" rx="5" fill="#B5F83D" fill-opacity=".22" stroke="#B5F83D"/>
    <text x="86" y="113" text-anchor="middle" fill="#B5F83D" font-size="8" font-weight="700" font-family="Inter,sans-serif">DEEP MID</text>
    <path d="M324 148 L206 60" fill="none" stroke="#da77f2" stroke-width="2.2"/>
    <path d="M34 62 Q150 96 86 110" fill="none" stroke="#B5F83D" stroke-width="2" stroke-dasharray="4 3"/>
    <circle cx="324" cy="148" r="9" fill="#0B0F14" stroke="#da77f2" stroke-width="2"/><text x="324" y="151" text-anchor="middle" fill="#fff" font-size="8" font-weight="700">S</text>
    <circle cx="30" cy="62" r="9" fill="#0B0F14" stroke="#B5F83D" stroke-width="2"/><text x="30" y="65" text-anchor="middle" fill="#fff" font-size="8" font-weight="700">R</text>
    <text x="180" y="214" text-anchor="middle" fill="#da77f2" font-size="9" font-weight="700" font-family="Inter,sans-serif">WIDE SERVE +1 VS DEEP-CENTER RETURN NEUTRALIZER</text>
  </svg>`;
  if(sp==='hockey')return `<svg class="tboard" viewBox="0 0 360 220" role="img" aria-label="Hockey 1-3-1 Power Play royal road seam diagram">
    <rect width="360" height="220" rx="10" fill="#132234"/><rect x="14" y="14" width="332" height="192" rx="38" fill="#1b3048" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
    <line x1="126" y1="14" x2="126" y2="206" stroke="#4dabf7" stroke-width="3" stroke-opacity=".7"/>
    <line x1="312" y1="22" x2="312" y2="198" stroke="#ff5c5c" stroke-width="2" stroke-opacity=".7"/>
    <line x1="220" y1="14" x2="220" y2="206" stroke="#B5F83D" stroke-width="1.5" stroke-dasharray="5 4" stroke-opacity=".6"/>
    <text x="220" y="28" text-anchor="middle" fill="#B5F83D" font-size="8.5" font-weight="700" font-family="Inter,sans-serif">ROYAL ROAD</text>
    <path d="M214 50 L214 170" fill="none" stroke="#B5F83D" stroke-width="2.2" stroke-dasharray="4 3"/>
    <path d="M214 50 L248 110 L294 110" fill="none" stroke="#ffd43b" stroke-width="2"/>
    ${[[148,110,'QB'],[214,50,'FL'],[214,170,'FR'],[248,110,'BMP'],[294,110,'NF']].map(([x,y,l])=>`<circle cx="${x}" cy="${y}" r="12" fill="#0B0F14" stroke="#4dabf7" stroke-width="2"/><text x="${x}" y="${y+3.5}" text-anchor="middle" fill="#F4F6F8" font-size="7.5" font-weight="700" font-family="JetBrains Mono,monospace">${l}</text>`).join('')}
    <text x="180" y="214" text-anchor="middle" fill="#4dabf7" font-size="9" font-weight="700" font-family="Inter,sans-serif">1-3-1 POWER PLAY · BUMPER + ROYAL-ROAD ONE-TIMER SEAM</text>
  </svg>`;
  return `<svg class="tboard" viewBox="0 0 360 220" role="img" aria-label="Volleyball serve-receive and middle-pipe split block diagram">
    <rect width="360" height="220" rx="10" fill="#2c2415"/><rect x="34" y="20" width="292" height="176" fill="#4b3a1c" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/>
    <line x1="180" y1="14" x2="180" y2="202" stroke="#fff" stroke-width="2.6"/>
    <line x1="132" y1="20" x2="132" y2="196" stroke="#fff" stroke-opacity=".55" stroke-dasharray="4 3"/>
    <line x1="228" y1="20" x2="228" y2="196" stroke="#fff" stroke-opacity=".55" stroke-dasharray="4 3"/>
    <path d="M164 62 L168 110" fill="none" stroke="#ffd43b" stroke-width="2.2"/>
    <path d="M164 62 Q132 108 120 112" fill="none" stroke="#B5F83D" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M164 62 L166 172" fill="none" stroke="#ff8a3d" stroke-width="2"/>
    ${[[164,62,'S'],[168,110,'MB'],[120,112,'PIPE'],[166,172,'OH'],[78,108,'LIB'],[86,162,'OH2']].map(([x,y,l])=>`<circle cx="${x}" cy="${y}" r="12" fill="#0B0F14" stroke="#ffd43b" stroke-width="2"/><text x="${x}" y="${y+3.5}" text-anchor="middle" fill="#F4F6F8" font-size="7.5" font-weight="700" font-family="JetBrains Mono,monospace">${l}</text>`).join('')}
    <text x="180" y="213" text-anchor="middle" fill="#ffd43b" font-size="9" font-weight="700" font-family="Inter,sans-serif">QUICK MIDDLE + BACK-ROW PIPE COMBO TO SPLIT DOUBLE-BLOCK</text>
  </svg>`;
}

/* ---------- live data diagnostic panels for football ---------- */
function liveFootballPanel(cat){
  if(cat==='injuries'){
    const curInj=RP.filter(p=>plInjury(p)).sort((a,b)=>b.val-a.val).slice(0,8);
    const highRisk=RP.map(p=>({p,days:sum(p.d.inj||[],r=>r[4]||0),cnt:(p.d.inj||[]).length})).filter(x=>x.days>=120).sort((a,b)=>b.days-a.days).slice(0,6);
    return `<div class="card pad" style="margin-bottom:14px">${blkH('Live Injury & Cover Radar (Embedded Transfermarkt Data) '+REAL,curInj.length+' tracked stars currently out')}
      <div class="cgrid"><div><div class="lbl">Currently sidelined · suggested internal cover</div>${curInj.length?curInj.map(p=>{const ij=plInjury(p);const cover=plTeamPlayers(p.tk).filter(x=>x.id!==p.id&&!plInjury(x)&&(x.pos===p.pos||POSG[x.pos]===POSG[p.pos])).slice(0,2);
        return`<div class="an-live-row"><div>${crest(p.tk,18)} ${plLink(p)} <span class="faint">(${esc(p.pos)} · ${fm(p.val)})</span><div class="faint" style="font-size:12px">${esc(ij[1])} · back ~${esc(fmtD(ij[3]))}</div></div><div class="faint" style="font-size:12px">Cover: ${cover.length?cover.map(c=>plLink(c)).join(', '):'Scout loan / academy'}</div></div>`}).join(''):'<div class="faint">No active injuries in snapshot.</div>'}</div>
      <div><div class="lbl">Highest cumulative injury-load risk (career days missed)</div>${highRisk.map(x=>`<div class="an-live-row"><div>${crest(x.p.tk,18)} ${plLink(x.p)} <span class="faint">(${esc(x.p.tk)})</span></div><div class="mono neg" style="font-size:12px">${x.days}d · ${x.cnt} injuries</div></div>`).join('')}</div></div></div>`;
  }
  if(cat==='transfers'){
    const exp=RP.filter(p=>p.contract&&+p.contract<=2027&&p.val>=35).sort((a,b)=>b.val-a.val).slice(0,8);
    const valueUp=RP.filter(p=>p.ch!=null&&p.ch>=.25&&p.age<=23).sort((a,b)=>b.ch-a.ch).slice(0,6);
    return `<div class="card pad" style="margin-bottom:14px">${blkH('Live Recruitment & Contract-Leverage Radar '+REAL,'from 500 tracked players')}
      <div class="cgrid"><div><div class="lbl">High-value Bosman / renewal risks (contract ≤ 2027)</div>${exp.map(p=>`<div class="an-live-row"><div>${crest(p.tk,18)} ${plLink(p)} <span class="faint">${esc(p.pos)} · ${p.age}y</span></div><div class="mono" style="font-size:12px"><b>${fm(p.val)}</b> · exp ${esc(p.contract)}</div></div>`).join('')}</div>
      <div><div class="lbl">Under-23 breakout value targets (highest 12m surge)</div>${valueUp.map(p=>`<div class="an-live-row"><div>${crest(p.tk,18)} ${plLink(p)} <span class="faint">${esc(p.pos)} · ${p.age}y</span></div><div class="mono pos" style="font-size:12px">${fm(p.val)} · ${sgn(p.ch*100,0)}%</div></div>`).join('')}</div></div></div>`;
  }
  if(cat==='funds'){
    const clubs=Object.values(TI).filter(t=>t.type==='club').map(t=>{const r=plTeamPlayers(t.name);const v=sum(r,p=>p.val);const top=r[0];return{t:t.name,v,n:r.length,age:r.length?avg(r,p=>p.age):0,dep:v&&top?top.val/v:0,top}}).filter(x=>x.n>=6).sort((a,b)=>b.v-a.v).slice(0,8);
    return `<div class="card pad" style="margin-bottom:14px">${blkH('Live Squad-Asset & Concentration Audit '+REAL,'top clubs by tracked market value')}
      <div class="tblw"><table class="ptbl"><thead><tr><th>Club</th><th class="r">Tracked value</th><th class="r">Players</th><th class="r">Avg age</th><th class="r">Top-asset share</th></tr></thead><tbody>${clubs.map(c=>`<tr data-go="${esc(lk('team',c.t))}"><td>${crest(c.t,20)} <b>${esc(c.t)}</b></td><td class="r mono" style="font-weight:700">${fm(c.v)}</td><td class="r mono">${c.n}</td><td class="r mono">${c.age.toFixed(1)}</td><td class="r mono ${c.dep>.22?'neg':'pos'}">${Math.round(c.dep*100)}% <span class="faint">(${esc(cut(lastNames(c.top.n),10))})</span></td></tr>`).join('')}</tbody></table></div></div>`;
  }
  return '';
}

/* ---------- interactive customizable tactical whiteboard (all 5 sports) ---------- */
const AN_SYS={
  soccer:['4-3-3','4-2-3-1','3-4-2-1','3-5-2','4-4-2'],
  basketball:['Spain PnR vs Drop','5-Out Pace & Space','2-3 Zone Buster','Switch-Everything Def'],
  tennis:['Serve +1 Wide & T','Deep-Middle Return','Slice & Drop-Shot'],
  hockey:['1-3-1 Power Play','2-1-2 Forecheck','1-2-2 Neutral Trap'],
  volleyball:['5-1 Quick + Pipe','W-Serve Receive','Double-Block Split']
};
const AN_PHASES=[['attack','Attacking Phase'],['defense','Defensive Structure'],['transition','Transition & Press']];

function interactiveBoard(sp,sys,phase,teamName){
  const phCol=phase==='attack'?'#22C55E':phase==='defense'?'#3B82F6':'#E5C158';
  const phLbl=AN_PHASES.find(x=>x[0]===phase)[1].toUpperCase();
  if(sp==='soccer'){
    const f=HFORM[sys]||HFORM['4-3-3'];
    const roster=teamName?plTeamPlayers(teamName):[];
    const used=new Set();
    const shift=phase==='attack'?12:phase==='defense'?-8:3;
    const nodes=f.map(([role,x,y],i)=>{
      const px=clamp(x*2.05+shift*(i>0?1:0.2),12,92);
      const py=y;
      let p=null;
      for(const pos of (PREF[role]||[role])){p=roster.find(z=>!used.has(z.id)&&z.pos===pos);if(p)break}
      if(!p)p=roster.find(z=>!used.has(z.id));
      if(p)used.add(p.id);
      const lbl=p?cut(lastNames(p.n),7):role;
      return `<g class="tb-node"><circle cx="${(px*3.6).toFixed(1)}" cy="${(py*2.2).toFixed(1)}" r="12" fill="#111417" stroke="${phCol}" stroke-width="2.2"/><text x="${(px*3.6).toFixed(1)}" y="${(py*2.2+3.5).toFixed(1)}" text-anchor="middle" fill="#F1F3F5" font-size="7.2" font-weight="700" font-family="JetBrains Mono,monospace">${esc(lbl)}</text></g>`;
    }).join('');
    const zone=phase==='attack'
      ?`<rect x="216" y="26" width="96" height="52" rx="8" fill="${phCol}" fill-opacity=".16" stroke="${phCol}" stroke-dasharray="4 3"/><text x="264" y="21" text-anchor="middle" fill="${phCol}" font-size="8.5" font-weight="700">OVERLOAD ZONE</text><path d="M180 110 Q240 52 292 78" fill="none" stroke="${phCol}" stroke-width="2.2" stroke-dasharray="5 3"/>`
      :phase==='defense'
      ?`<rect x="74" y="34" width="88" height="152" rx="8" fill="${phCol}" fill-opacity=".15" stroke="${phCol}" stroke-dasharray="4 3"/><text x="118" y="26" text-anchor="middle" fill="${phCol}" font-size="8.5" font-weight="700">COMPACT BLOCK (&lt;28M)</text>`
      :`<rect x="148" y="38" width="86" height="144" rx="8" fill="${phCol}" fill-opacity=".14" stroke="${phCol}" stroke-dasharray="4 3"/><text x="191" y="28" text-anchor="middle" fill="${phCol}" font-size="8.5" font-weight="700">5-SEC COUNTER-PRESS TRAP</text><path d="M168 110 L272 64 M168 110 L272 156" fill="none" stroke="${phCol}" stroke-width="2" stroke-dasharray="4 3"/>`;
    return `<svg class="tboard" viewBox="0 0 360 220" role="img" aria-label="Interactive football board ${esc(sys)} ${esc(phLbl)}">
      <rect width="360" height="220" rx="10" fill="#133824"/><g fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.3"><rect x="10" y="10" width="340" height="200"/><line x1="180" y1="10" x2="180" y2="210"/><circle cx="180" cy="110" r="28"/><rect x="10" y="55" width="44" height="110"/><rect x="306" y="55" width="44" height="110"/></g>
      ${zone}${nodes}
      <text x="180" y="214" text-anchor="middle" fill="${phCol}" font-size="8.5" font-weight="700" font-family="JetBrains Mono,monospace">${esc(sys)} · ${phLbl}${teamName?' · '+esc(teamName.toUpperCase()):''}</text>
    </svg>`;
  }
  return tacticBoard(sp).replace(/<\/svg>$/,`<rect x="10" y="10" width="136" height="18" rx="5" fill="rgba(17,20,23,.85)" stroke="${phCol}"/><text x="78" y="22" text-anchor="middle" fill="${phCol}" font-size="8" font-weight="700" font-family="JetBrains Mono,monospace">${esc(cut(sys,18))} · ${phase.toUpperCase()}</text></svg>`);
}

function riskGaugeSvg(score){
  const p=clamp(Math.round(score),0,100),r=46,c=Math.PI*r,off=c*(1-p/100);
  const col=p>=70?'#E5484D':p>=45?'#E5C158':'#22C55E';
  const lbl=p>=70?'CRITICAL':p>=45?'ELEVATED':'CONTROLLED';
  return `<div class="rk-gauge"><svg viewBox="0 0 120 74" width="144" height="88" role="img" aria-label="Risk index ${p}"><path d="M14 62 A46 46 0 0 1 106 62" fill="none" stroke="#262C34" stroke-width="10" stroke-linecap="round"/><path d="M14 62 A46 46 0 0 1 106 62" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/><text x="60" y="50" text-anchor="middle" fill="#F1F3F5" font-family="JetBrains Mono,monospace" font-weight="700" font-size="22">${p}</text><text x="60" y="65" text-anchor="middle" fill="${col}" font-family="Inter,sans-serif" font-weight="700" font-size="8.5" letter-spacing=".8">${lbl}</text></svg></div>`;
}

function problemCard(item,horizon='both'){
  const sevCls=item.sev==='Critical'?'bad':item.sev==='High'?'mid':'ok';
  const chk=SD.anChecks||{};
  const showShort=horizon==='both'||horizon==='short';
  const showLong=horizon==='both'||horizon==='long';
  return `<article class="card pad an-card ${sevCls}">
    <div class="n-top" style="margin-bottom:6px"><span class="bdg ${sevCls}">${esc(item.sev)} priority</span><span class="faint mono" style="font-size:11px;margin-left:auto">${esc(item.id.toUpperCase())}</span></div>
    <h3 style="font-size:16px;margin-bottom:8px">${esc(item.title)}</h3>
    <div class="an-kpi"><b>Data trigger:</b> <span class="mono">${esc(item.kpi)}</span></div>
    <div class="an-sec"><b>Diagnosis:</b> ${esc(item.diag)}</div>
    <div class="an-sol-grid" style="${showShort&&showLong?'':'grid-template-columns:1fr'}">
      ${showShort?`<div class="an-sol"><b>Immediate fix (0–14 days)</b><p>${esc(item.short)}</p></div>`:''}
      ${showLong?`<div class="an-sol"><b>Structural solution (Season+)</b><p>${esc(item.long)}</p></div>`:''}
    </div>
    <div class="an-impact"><b>Expected impact:</b> ${esc(item.impact)}</div>
    <div class="an-steps"><div class="lbl" style="margin:8px 0 4px">Execution checklist</div>${item.steps.map((s,i)=>{const k=item.id+'-'+i;return`<label class="chk an-chk"><input type="checkbox" data-sh-chk="anstep" data-v="${esc(k)}" ${chk[k]?'checked':''}> <span>${esc(s)}</span></label>`}).join('')}</div>
  </article>`;
}

function vAnalyticsWorkbench(sp,D){
  const sysList=AN_SYS[sp]||['Default'];
  const sys=sysList.includes(UI.anSys)?UI.anSys:sysList[0];
  const phase=UI.anPhase||'attack';
  const teamOpts=sp==='soccer'
    ?Object.values(TI).filter(t=>t.type==='club'&&t.rank).sort((a,b)=>a.rank-b.rank).slice(0,30).map(t=>t.name)
    :uniq((typeof MS_PLAYERS!=='undefined'?MS_PLAYERS:[]).filter(p=>p.sport===sp).map(p=>p.team));
  const selTeam=teamOpts.includes(UI.anTeam)?UI.anTeam:'';
  const cObj=selTeam&&typeof coachOf==='function'?coachOf(selTeam):null;
  return `<section class="card an-hero">
    <div class="an-hero-grid">
      <div class="an-hero-ctrl">
        <div class="n-top" style="margin-bottom:8px">${sportDot(sp)}<span class="mono faint" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase">INTERACTIVE TACTICAL STUDIO · ${esc(D.label)}</span></div>
        <h3 style="font-size:20px;margin-bottom:6px">Configure System, Phase &amp; Team Context</h3>
        <p class="muted" style="font-size:13px;margin:0 0 12px">Switch formation, phase of play, or attach a real team to inspect live matchups, coach profile and tailored solutions.</p>
        <div class="form" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
          <label>Tactical system<select id="ansys">${sysList.map(x=>`<option ${x===sys?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
          <label>Attach team (optional)<select id="anteam"><option value="">— Generic ${esc(SPORTS[sp])} —</option>${teamOpts.map(t=>`<option value="${esc(t)}" ${t===selTeam?'selected':''}>${esc(t)}</option>`).join('')}</select></label>
        </div>
        <div class="seg" style="margin-top:10px" role="group">${AN_PHASES.map(([v,l])=>`<button class="${phase===v?'on':''}" data-sh="anphase" data-v="${v}">${esc(l)}</button>`).join('')}</div>
        ${selTeam?`<div class="an-team-strip">${crest(selTeam,28)}<div style="min-width:0;flex:1"><b>${esc(selTeam)}</b> <span class="faint" style="font-size:12px">${TI[selTeam]?'Elo '+TI[selTeam].elo:''}${cObj?' · Coach: '+esc(cObj.name):''}</span></div>${cObj&&cObj.img?`<img class="coach-av sm" src="${esc(cObj.img)}" alt="${esc(cObj.name)}" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</div>`:''}
        <div class="facts" style="margin:12px 0 0">${D.kpis.map(([l,v])=>`<div class="fact"><div class="l">${esc(l)}</div><div class="v" style="font-size:12px">${esc(v)}</div></div>`).join('')}</div>
      </div>
      <div class="an-hero-board">${interactiveBoard(sp,sys,phase,selTeam)}</div>
    </div>
  </section>`;
}

function vAnalyticsOverview(sp,D){
  const cats=['injuries','tactics','transfers','funds','legal'];
  return `${vAnalyticsWorkbench(sp,D)}
  <div class="an-matrix">${cats.map(c=>{const meta=AN_CATS.find(x=>x[0]===c);const items=D[c];const crits=items.filter(x=>x.sev==='Critical').length;
    return `<div class="card pad an-pillar p-${c}"><div class="n-top"><b style="font-size:15px">${esc(meta[1])}</b>${crits?`<span class="bdg bad" style="margin-left:auto">${crits} critical</span>`:''}</div>
    <div class="faint" style="font-size:12px;margin:3px 0 8px">${esc(meta[2])}</div>
    <ul class="an-list">${items.map(x=>`<li><span class="bdg ${x.sev==='Critical'?'bad':x.sev==='High'?'mid':'ok'}">${x.sev[0]}</span> ${esc(x.title)}</li>`).join('')}</ul>
    <button class="btn sm" data-sh="tab" data-k="an" data-v="${c}" style="margin-top:10px">Open ${esc(meta[1])} (${items.length}) →</button></div>`}).join('')}</div>`;
}

function vAnalyticsSolver(sp,D){
  const S=UI.solver;
  const rk=UI.anRisk||{inj:55,tac:60,fin:45,leg:30};
  const compRisk=Math.round((rk.inj*0.3+rk.tac*0.3+rk.fin*0.25+rk.leg*0.15));
  const topDriver=[['injuries',rk.inj],['tactics',rk.tac],['funds',rk.fin],['legal',rk.leg]].sort((a,b)=>b[1]-a[1])[0][0];
  const clubs=Object.values(TI).filter(t=>t.type==='club'&&t.rank).sort((a,b)=>a.rank-b.rank).slice(0,40);
  const cat=S.cat||'tactics';
  const items=D[cat]||[];
  const selItem=items.find(x=>x.id===S.item)||items[0];
  const club=sp==='soccer'&&S.club&&TI[S.club]?TI[S.club]:null;
  let clubCtx='';
  if(club){
    const roster=plTeamPlayers(club.name),inj=roster.filter(p=>plInjury(p)),exp=roster.filter(p=>p.contract&&+p.contract<=2027),fl=lastOf(club.name,5);
    clubCtx=`<div class="card pad" style="margin-bottom:12px;border-color:var(--accent)">${blkH('Live Club Context · '+esc(club.name)+' '+REAL,'auto-pulled from embedded dataset')}
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px">${crest(club.name,40)}<div><b>${esc(club.name)}</b> <span class="faint">· Elo ${club.elo} (${ord(club.rank)}) · Tracked squad ${fm(sum(roster,p=>p.val))}</span><div style="margin-top:3px">${fl.slice().reverse().map(r=>pill(outcome({h:r.h,a:r.a,hs:r.hs,as:r.as},club.name))).join('')}</div></div></div>
      <div class="muted" style="font-size:12px">Active injuries: <b>${inj.length}</b> ${inj.length?'('+inj.map(p=>esc(p.n)).join(', ')+')':''} · Contracts ≤2027: <b>${exp.length}</b> ${exp.slice(0,3).map(p=>esc(p.n)).join(', ')}</div></div>`;
  }
  const cases=SD.cases||[];
  return `<div class="card pad" style="margin-bottom:14px">
    <div class="an-sim-grid">
      <div>${blkH('Live Risk Simulator','adjust sliders to match your club/player reality')}
        <div class="form" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
          <label>Injury &amp; fatigue load <span class="mono" id="rkv1">${rk.inj}%</span><input type="range" id="rk1" min="0" max="100" value="${rk.inj}"></label>
          <label>Tactical vulnerability <span class="mono" id="rkv2">${rk.tac}%</span><input type="range" id="rk2" min="0" max="100" value="${rk.tac}"></label>
          <label>Budget / cap strain <span class="mono" id="rkv3">${rk.fin}%</span><input type="range" id="rk3" min="0" max="100" value="${rk.fin}"></label>
          <label>Legal &amp; schedule risk <span class="mono" id="rkv4">${rk.leg}%</span><input type="range" id="rk4" min="0" max="100" value="${rk.leg}"></label>
        </div>
      </div>
      <div class="an-sim-out">${riskGaugeSvg(compRisk)}<div class="faint" style="font-size:12px;text-align:center">Top driver: <b style="color:var(--ink);text-transform:uppercase">${esc(topDriver)}</b><br><button class="btn sm" style="margin-top:6px" data-sh="tab" data-k="an" data-v="${topDriver}">Jump to ${esc(topDriver)} fixes →</button></div></div>
    </div>
  </div>
  <div class="cgrid">
    <form class="card pad" data-sh-form="ansolve">
      <div class="blk-h">Interactive Case Solver<span>tailored 3-phase blueprint</span></div>
      <div class="form" style="grid-template-columns:minmax(0,1fr)">
        <label>Problem category<select id="solcat" name="cat">${['injuries','tactics','transfers','funds','legal'].map(c=>`<option value="${c}" ${cat===c?'selected':''}>${esc(AN_CATS.find(x=>x[0]===c)[1])}</option>`).join('')}</select></label>
        <label>Specific issue<select id="solitem" name="item">${items.map(x=>`<option value="${esc(x.id)}" ${selItem&&selItem.id===x.id?'selected':''}>[${esc(x.sev)}] ${esc(x.title)}</option>`).join('')}</select></label>
        ${sp==='soccer'?`<label>Attach real club data (optional)<select id="solclub" name="club"><option value="">— Generic club —</option>${clubs.map(c=>`<option value="${esc(c.name)}" ${S.club===c.name?'selected':''}>${esc(c.name)} (Elo ${c.elo})</option>`).join('')}</select></label>`:''}
        <label>Urgency / Stage<select name="stage"><option>Mid-season crisis (48h)</option><option>Pre-playoff / knockout prep</option><option>Transfer window planning</option><option>Off-season rebuild</option></select></label>
        <label>Your situation notes (optional)<textarea name="notes" maxlength="400" placeholder="Add specific players, budget numbers, or opponent details..."></textarea></label>
      </div>
      <div class="btns" style="margin-top:10px"><button class="btn pri" type="submit">Save action plan</button><button type="button" class="btn" data-sh="anpost" data-id="${esc(selItem?selItem.id:'')}">Post to Forum</button></div>
    </form>
    <div>
      ${clubCtx}
      ${selItem?`<div class="card pad">${blkH('Recommended Action Plan',esc(D.label)+' · '+esc(AN_CATS.find(x=>x[0]===cat)[1]))}
        <h3 style="margin-bottom:8px">${esc(selItem.title)}</h3>
        <div class="an-phase"><b>Phase 1 · 0–48 Hours (Triage)</b><p>${esc(selItem.diag)} Monitor: <span class="mono">${esc(selItem.kpi)}</span>.</p></div>
        <div class="an-phase"><b>Phase 2 · Days 3–14 (Immediate Mitigation)</b><p>${esc(selItem.short)}</p></div>
        <div class="an-phase"><b>Phase 3 · Season / Structural Fix</b><p>${esc(selItem.long)}</p></div>
        <div class="an-impact"><b>Target outcome:</b> ${esc(selItem.impact)}</div>
      </div>`:''}
    </div>
  </div>
  ${cases.length?`<div class="card pad" style="margin-top:14px">${blkH('Your saved case plans','stored in this browser')}${cases.map(c=>`<div class="cmt"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span><span class="bdg ok">${esc(SPORTS[c.sport]||c.sport)}</span> <span class="bdg k">${esc(c.cat)}</span> <b>${esc(c.title)}</b>${c.club?' · '+esc(c.club):''}</span><button class="btn sm" data-sh="casedel" data-id="${c.id}">Delete</button></div><div class="faint" style="font-size:12px;margin-top:3px">${esc(c.stage)} · ${esc(fmtDT(c.ts))}</div>${c.notes?`<p>${esc(c.notes)}</p>`:''}<p style="color:var(--ink)"><b>Fix:</b> ${esc(c.short)}</p></div>`).join('')}</div>`:''}`;
}

function vAnalytics(){
  const sp=(UI.anSport&&AN_DB[UI.anSport])?UI.anSport:(state.sport!=='all'&&AN_DB[state.sport]?state.sport:'soccer');
  const D=AN_DB[sp];
  const tab=curTab('an','overview');
  const sev=UI.anSev||'all',hor=UI.anHor||'both',q=fold(UI.anQ||'');
  let body='';
  if(tab==='overview')body=vAnalyticsOverview(sp,D);
  else if(tab==='solver')body=vAnalyticsSolver(sp,D);
  else{
    const items=(D[tab]||[]).filter(x=>(sev==='all'||x.sev===sev)&&(!q||fold(x.title+' '+x.diag+' '+x.short+' '+x.long+' '+x.kpi).includes(q)));
    body=(tab==='tactics'?vAnalyticsWorkbench(sp,D):'')+
      (sp==='soccer'?liveFootballPanel(tab):'')+
      `<div class="card pad" style="margin-bottom:12px"><div class="toolbar">
        <div class="seg" role="group" aria-label="Priority">${[['all','All priorities'],['Critical','Critical'],['High','High'],['Medium','Medium']].map(([v,l])=>`<button class="${sev===v?'on':''}" data-sh="ansev" data-v="${v}">${l}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="Horizon">${[['both','Full solution'],['short','0–14d only'],['long','Season+ only']].map(([v,l])=>`<button class="${hor===v?'on':''}" data-sh="anhor" data-v="${v}">${l}</button>`).join('')}</div>
        <input class="search" id="anq" type="search" placeholder="Filter problems &amp; keywords" value="${esc(UI.anQ||'')}" aria-label="Filter problems">
      </div></div>`+
      `<div class="an-cards">${items.map(x=>problemCard(x,hor)).join('')||'<div class="card empty">No playbooks match these filters. Try "All priorities" or clear search.</div>'}</div>`;
  }
  return `${secH('Jogametrics · Tactics & Analytics Studio','Interactive tactical whiteboard, live risk simulator, and flexible problem-solution playbooks across all 5 sports (November 2026).','<button class="btn pri sm" data-sh="tab" data-k="an" data-v="solver">+ Risk Simulator &amp; Solver</button>')}
  <div class="an-sports" role="group" aria-label="Select sport for analytics">${Object.keys(AN_DB).map(s=>`<button class="sp ${sp===s?'on':''}" data-sh="ansp" data-v="${s}">${sportDot(s)}${esc(SPORTS[s])}</button>`).join('')}</div>
  ${tabs('an',AN_CATS.map(([v,l])=>[v,l]),'overview')}
  <div class="tabbody">${body}</div>`;
}
