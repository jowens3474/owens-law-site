// What Passed: every bill that became law, explained in plain words. Each
// entry follows the same shape so a reader who has read one knows where to
// look in the next: what it does, why it happened, what is behind it, what
// it costs and who pays, what changes for you, and what to watch for.
//
// Write for a bright 12-year-old: short sentences, no jargon without a
// one-line definition, and dollar figures a household can picture. Every
// number, name, date and quote should trace to a source listed in
// `sources`; where it cannot, the entry says so. The desk script
// (scripts/laws-desk.mjs) inserts new entries at the top of LAWS.
import { cache } from "react";
import { todayLocalIso } from "./posts";
import { smarten } from "./typography";

export const LAW_TOPICS = [
  "Taxes and budget",
  "Schools",
  "Health care",
  "Public safety",
  "Elections",
  "Business and jobs",
  "Housing and property",
  "Courts and families",
  "Local government",
  "Environment and outdoors",
  "Technology",
  "Transportation",
  "Sports and NIL",
] as const;

export type LawTopic = (typeof LAW_TOPICS)[number];

export interface LawSource {
  name: string; // "Bill text (Mississippi Legislature)", "Mississippi Today"
  url: string;
}

export interface Law {
  slug: string; // becomes /laws/<slug>
  bill: string; // "SB 2588"
  title: string; // plain headline, under 90 characters
  officialTitle?: string; // short title as enacted, e.g. "SHIELD Act"
  session: string; // "2026 Regular Session"
  becameLaw: "signed" | "without signature" | "veto overridden";
  signedOn?: string; // ISO yyyy-mm-dd; the day the governor acted
  effective: string; // ISO yyyy-mm-dd; the day the law starts
  effectiveNote?: string; // "Parts of it start Jan. 1, 2027."
  topics: LawTopic[];
  oneSentence: string; // the whole law in one plain sentence
  whatItDoes: string[]; // paragraphs
  whyItHappened: string[];
  whatsBehindIt: string[]; // who pushed it, who fought it, the politics and money
  whatItCosts: string[]; // dollars, who pays, what the Legislature's own estimate said
  whatChangesForYou: string[];
  jackson?: string[]; // what it means for Jackson specifically, when there is something to say
  watchFor: string[]; // dates, lawsuits, next steps
  sources: LawSource[]; // the bill first, then everything else used
  author: string;
  // An entry opened before its date has its not-found page cached for at most
  // an hour; the first visit after that still gets it while the page refreshes
  // (lib/not-found-cap.ts).
  date: string; // ISO yyyy-mm-dd; publication date (future dates stay hidden)
  updated?: string;
  note?: string; // reporting note shown at the end
}

export const LAWS: Law[] = [
  {
    slug: "mississippi-math-act-literacy-graduation-requirements",
    bill: "SB 2294",
    title: "Mississippi Math Act adds math coaches, reading help and new diploma rules",
    officialTitle: "Mississippi Math Act",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    effectiveNote: "The financial literacy, civics and reading specialist requirements begin in the 2027-2028 school year, and the computer science credit starts with ninth graders in 2029-2030.",
    topics: ["Schools"],
    oneSentence: "Mississippi now pays for math coaches and math screening in early grades, extends reading help through eighth grade, and adds new diploma requirements.",
    whatItDoes: [
      "The biggest change is math. The law creates the Mississippi Math Act and a program called Moving Mathematics in Mississippi, or M3, inside the state Department of Education. It expands math coaching for teachers in kindergarten through 12th grade, with priority in grades 2 through 6, according to a Mississippi First summary of the conference report.",
      "Schools must screen every kindergarten through fifth grade student in math at least three times a year. A student who scores below grade level gets an Individualized Math Plan, a written plan for extra help, and parents are notified. A new algebra-readiness score on the fifth grade state math test guides middle school placement, but the law says it cannot be used alone to hold a student back.",
      "The law also extends the state's reading push into grades 4 through 8. Students with a reading deficiency get an Individual Reading Plan within 30 days, and schools must notify parents within 10 days.",
    ],
    whyItHappened: [
      "Mississippi's reading gains came from a 2013 law that focused on kindergarten through third grade. Lawmakers said the help faded after that. Sen. Dennis DeBar, the Senate Education Committee chairman, told the Senate on April 1 that proficiency was declining in grades four through eight, the Mississippi Free Press reported.",
      "The math numbers are weaker still. Just 38% of Mississippi fourth graders and 22% of eighth graders scored at or above proficient in math on the 2024 national test, according to The 74. Sen. Nicole Boyd, an Oxford Republican, said eighth grade math was the trouble spot.",
    ],
    whatsBehindIt: [
      "The bill started as a narrower measure sponsored by Sen. Chris Johnson, a Hattiesburg Republican, with Sen. Sarita Simmons as co-sponsor. The House Education Committee replaced its language, and the final version folded in pieces of several bills that had died, including Boyd's math bill and a financial literacy bill.",
      "It passed with no recorded opposition. The Senate voted 52 to 0 on February 5, the House 122 to 0 on February 19, and both chambers adopted the conference report 52 to 0 and 121 to 0 on April 1, according to the bill tracking site Delilah. Gov. Tate Reeves signed it April 8.",
      "One fight was over an eighth grade reading gate, a test students would have had to pass to move up. The Senate version had it and the conference report removed it. Rep. Rob Roberson, the House Education Committee chairman, told the House that holding a child back in eighth grade means \"you're probably going to lose that child.\"",
    ],
    whatItCosts: [
      "Lawmakers put money behind it. House Bill 1940, an appropriations bill, set aside $3,480,000 for the Mississippi Math Act and $9,000,000 for the reading expansion for the year ending June 30, 2027. It also included $120,600 to add financial literacy to grades 6 through 8.",
      "The state Department of Education put the math figure at $3.45 million and said the Legislature continued a $5 million yearly math appropriation and $15 million a year for the kindergarten through third grade reading law, the Gazebo Gazette reported.",
      "The Wire could not find a fiscal note estimating the long-term cost, or any cost or fee that falls on a household. The money comes from the State General Fund, so the state pays.",
    ],
    whatChangesForYou: [
      "If you have a child in kindergarten through fifth grade, expect math screening three times this school year. If your child scores below grade level, you should get a notice and a written math plan. Ask your school for the plan and for the fifth grade algebra-readiness score.",
      "If you have a child in grades 4 through 8 who is behind in reading, you should be notified within 10 days and get a reading plan within 30 days. The notice must be in your home language.",
      "For diplomas, the J.P. Wilemon Jr. Financial Literacy Act requires students graduating in 2032 and later to earn a half credit in personal finance. Starting with ninth graders in 2029-2030, students need one computer science credit, which must cover emerging technology such as artificial intelligence. Civics will be taught inside existing history and government courses starting in 2027-2028.",
    ],
    jackson: [
      "The Wire found no Jackson-specific provision in the law.",
    ],
    watchFor: [
      "The law told the Department of Education to set the fifth grade algebra-readiness cut score by December 1, 2026. The Wire could not read the department's page to confirm the number, so ask your school district.",
      "The department must file its first annual report on the math program in 2027. It must also publish a public dashboard with district-level results.",
      "In the 2027-2028 school year, the reading specialist requirement, the middle school financial literacy lessons, the civics standards and the eighth grade reading remediation rule all begin.",
    ],
    sources: [
      { name: "Mississippi Legislature, House Bill 1940 as passed the House (appropriations)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1900-1999/HB1940PS.htm" },
      { name: "Mississippi First, SB 2294 conference report summary", url: "https://www.mississippifirst.org/wp-content/uploads/2026/02/SB2294_ConfReport_Summary.pdf" },
      { name: "Mississippi First, 2026 legislative session review", url: "https://www.mississippifirst.org/2026-legislative-session-review" },
      { name: "Mississippi Free Press, New Mississippi Law Aims to Improve Reading, Math, Financial Literacy, Computer Science and Civics", url: "https://www.mississippifreepress.org?p=357957" },
      { name: "The 74, Mississippi Lawmakers Push Plan For a Math Miracle", url: "https://www.the74million.org/article/mississippi-lawmakers-push-plan-for-a-math-miracle" },
      { name: "Gazebo Gazette, New Initiatives to Strengthen Student Achievement Being Implemented Statewide", url: "https://thegazebogazette.com/2026/07/new-initiatives-to-strengthen-student-achievement-being-implemented-statewide" },
      { name: "Magnolia Tribune, From teacher pay to illegal immigration: New laws set to take effect in Mississippi", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "Magnolia Tribune, Mississippi receives high marks for instilling financial literacy in high schoolers", url: "https://magnoliatribune.com/2026/12/11/mississippi-receives-high-marks-for-instilling-financial-literacy-in-high-schoolers" },
      { name: "Delilah, Mississippi SB 2294 bill page with vote history", url: "https://delilahusa.com/bills/9240006521" },
      { name: "Progress Learning, Mississippi SB 2294: Understanding the New Math, Literacy, and Graduation Mandates", url: "https://progresslearning.com/news-blog/mississippi-sb-2294-new-mandates" },
    ],
    author: "Jackson Wire Staff",
    date: "2027-01-01",
    note: "The Wire read the bill's conference report summary, the appropriations bill that funds it, and news coverage from the Mississippi Free Press, The 74, Magnolia Tribune and the Gazebo Gazette. The Legislature's own bill status page and the Department of Education's July 2026 board item both refused our requests, so the vote counts and the algebra-readiness cut score come from a bill tracking site and a news account rather than the official record. The Wire did not contact the sponsor or the department. Progress Learning sells intervention software to schools, so its breakdown was used only for dates and requirements that match the other sources.",
  },
  {
    slug: "wireless-voting-equipment-ban",
    bill: "HB 858",
    title: "Mississippi bars voting scanners that can go wireless during an election",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-03-20",
    effective: "2026-07-01",
    topics: ["Elections","Technology"],
    oneSentence: "Mississippi now bars optical mark reading voting equipment that can establish a wireless connection while it is in use during an election.",
    whatItDoes: [
      "The bill adds a new rule to Section 23-15-507 of the Mississippi Code, the list of conditions voting equipment must meet before a county may buy or use it. Starting July 1, 2026, that equipment cannot be capable of establishing wireless connections when in use during an election.",
      "Optical mark reading equipment, called OMR, is the gear that reads marks voters make on paper ballots. The bill adds the wireless limit as item (k) on the existing list of requirements.",
      "The ban has a carve-out. The bill says it does not prohibit wireless hardware inside the voting system, as long as that hardware cannot be used during the election.",
    ],
    whyItHappened: [
      "The bill itself does not explain the problem it targets. Its title says only that it would prohibit OMR voting equipment from being capable of establishing wireless connections during an election.",
      "The same wireless limit already applied to equipment bought with state grant money. Section 23-15-533.2, which the bill brings forward unchanged, says machines bought through the Mississippi Voting Modernization Grant Program cannot have wireless remote connections.",
      "The Wire could not find a news report, a fiscal note or a sponsor statement explaining what prompted the bill this session.",
    ],
    whatsBehindIt: [
      "Rep. Sanford, whose first name the legislative record the Wire read does not show, filed the bill, and it went to the House Apportionment and Elections Committee and then the Senate Elections Committee.",
      "The House passed it 116 to 1 on February 4, 2026, with Rep. Scott the only no vote, according to the official House vote record. The Senate passed it 52 to 0 on March 10, 2026, on a motion by Sen. England.",
      "The Wire found no organized support or opposition, no lobbyist spending and no debate over the bill in the pages it read. Gov. Tate Reeves approved it on March 20, 2026, according to the Legislature's bill history.",
    ],
    whatItCosts: [
      "The Legislature's bill history links a fiscal note for the bill, but the Wire could not open that file. The Wire could not find a published estimate of what the rule costs the state.",
      "The bill itself appropriates no money. It leaves the Voting Modernization Grant Program, which reimburses counties for voting systems, as it was.",
      "The Wire could not find a figure for what a county would pay to replace equipment that does not meet the new rule, or which counties, if any, would have to replace anything.",
    ],
    whatChangesForYou: [
      "For most voters, the ballot and the polling place stay the same. The rule governs which machines a county may buy and use, not how a voter marks a ballot.",
      "The change falls on county election officials, who must make sure any OMR equipment they acquire or use meets the new condition. The Wire could not find a county-by-county list of equipment affected.",
      "The bill sets no fine and no criminal penalty. The rule sits inside the list of conditions equipment must meet to be acquired or used under this chapter of state law.",
    ],
    watchFor: [
      "The rule took effect July 1, 2026, so it applies to elections held after that date, including the 2026 general election.",
      "The Wire found no lawsuit challenging the bill and no agency rulemaking scheduled to carry it out. The bill directs no state agency to write new rules.",
      "The Legislature's bill history shows no later amendment to the wireless condition as of the date the Wire read it.",
    ],
    sources: [
      { name: "Mississippi Legislature, HB 858 bill history and status, 2026 Regular Session", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/HB/HB0858.xml" },
      { name: "HB 858 as sent to the governor (full text)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/0800-0899/HB0858SG.htm" },
      { name: "HB 858 as introduced (full text)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/0800-0899/HB0858IN.htm" },
      { name: "HB 858 as passed the House (full text)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/0800-0899/HB0858PS.htm" },
      { name: "Mississippi House of Representatives vote record on HB 858, February 4, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0300013.pdf" },
      { name: "Mississippi State Senate vote record on HB 858, March 10, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0640009.pdf" },
      { name: "Ballotpedia News, Mississippi legislators enact citizenship checks for voter list maintenance, seven other election-related bills, April 20, 2026", url: "https://news.ballotpedia.org/2026/04/20/mississippi-legislators-enact-citizenship-checks-for-voter-list-maintenance-seven-other-election-related-bills/" },
      { name: "Mississippi Legislature home page (measure search portal)", url: "https://legislature.ms.gov/" },
      { name: "Office of Gov. Tate Reeves, newsroom", url: "https://www.governorreeves.ms.gov/news/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-30",
    note: "The Wire read the bill history, the introduced, House-passed and governor's versions of the text, and both roll-call records, plus Ballotpedia's April 20, 2026 summary of the session's election bills. Web search was unavailable this run, so the Wire could not pull news coverage from Mississippi Today, Magnolia Tribune, WLBT or other outlets, and it could not open the fiscal note file linked from the bill history. The Wire did not contact Rep. Sanford, the committees or the governor's office. The bill history shows the governor approved the bill on March 20, 2026, and the text sets a July 1, 2026 effective date. The vote counts come from the official records, not from news reports.",
  },
  {
    slug: "outdoor-stewardship-fund-board-expense-cap",
    bill: "HB 1941",
    title: "Mississippi caps what its outdoor stewardship fund can spend on board expenses",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Environment and outdoors","Taxes and budget"],
    oneSentence: "Mississippi now lets its outdoor stewardship fund spend up to 2% on board expenses, capped at $300,000 a year.",
    whatItDoes: [
      "HB 1941 changes one sentence in state law about the Mississippi Outdoor Stewardship Trust Fund. That fund pays for trails, parks, wetlands and wildlife habitat. The board that runs it may now use up to 2% of the fund's money for its own expenses, but never more than $300,000 in a fiscal year.",
      "The old rule let the board and the Department of Finance and Administration use up to 3% of the fund, with no dollar cap. The bill as sent to the governor says the money covers the board's \"actual expenses\" in carrying out its duties.",
      "The bill also keeps an existing rule: any unspent, unappropriated money above $20 million at the end of a fiscal year goes back to the State General Fund. The law took effect July 1, 2026.",
    ],
    whyItHappened: [
      "The bill's own title says its purpose is to revise how much of the fund may be used to defray the board's expenses. The Legislature's bill history lists no statement of intent beyond that.",
      "The Sportsmen's Alliance, which tracked the session, described the bill as ensuring the board \"has the necessary resources to manage conservation projects across the state.\" The Wire could not find a fiscal note or a news report explaining the specific problem lawmakers were fixing.",
    ],
    whatsBehindIt: [
      "Reps. Trey Lamar and C. Scott Bounds, both Republicans, filed the bill in the House Ways and Means Committee. It passed the House 118 to 0 on February 25, 2026, with three members absent or not voting.",
      "The Senate rewrote it. On March 11, 2026, senators passed their version 33 to 16, with one absent and two voting present. That version would have let the board spend up to 3% with no dollar cap.",
      "The House declined to agree, and a conference committee was named. A conference committee is a small group of House and Senate members who settle the differences between the two versions. The final report kept the 2% rate and added the $300,000 cap. Both chambers then adopted it without a single no vote: 118 to 0 in the House and 52 to 0 in the Senate.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note for this bill. The Legislature's bill history links to one, but the link returned an error when the Wire tried to open it.",
      "The cap is the number that matters to a household: the board can spend no more than $300,000 of the fund's money on itself in any fiscal year. At the old 3% rate, a fund holding $20 million could have put $600,000 toward expenses.",
      "The bill does not raise a tax or a fee. The money comes out of the trust fund, which the bill says consists of money appropriated by the Legislature. The Wire could not find a published figure for how much the fund holds today.",
    ],
    whatChangesForYou: [
      "Most households will notice nothing directly. The change is about how much of a conservation fund pays for the board's own costs rather than for projects.",
      "The projects the fund pays for are the ones you would see: state park trails, county and city parks, wetland restoration, and land bought to protect drinking water or wildlife habitat. The bill says land may not be taken by eminent domain, which is the government's power to force a sale.",
      "Groups that want money must apply to the board. A county, city, state agency or nonprofit that gets a grant normally has two years to spend it, or it must explain why and may have to return the money. The Wire found no application deadline in the bill.",
    ],
    watchFor: [
      "The cap applies starting with the fiscal year that began July 1, 2026, so the first test is the board's spending in that year.",
      "The bill requires annual independent audits of fund spending, sent to the governor, lieutenant governor, speaker and several committee chairs. Those audits are where the expense cap would show up.",
      "The Wire found no lawsuit over this bill. The Legislature's site lists 2026 extraordinary sessions, and the Wire could not find this bill on any of their calendars.",
    ],
    sources: [
      { name: "Mississippi Legislature, HB 1941 bill history and status (2026 Regular Session)", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/HB/HB1941.xml" },
      { name: "Mississippi Legislature, HB 1941 as sent to the governor", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1900-1999/HB1941SG.htm" },
      { name: "Mississippi Legislature, HB 1941 as introduced", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1900-1999/HB1941IN.htm" },
      { name: "Mississippi Legislature, Senate Committee Amendment No. 1 to HB 1941", url: "https://billstatus.ls.state.ms.us/documents/2026/html/sam/HB1941_S_Cmte_Amend_01.htm" },
      { name: "Mississippi Legislature, Conference Report No. 2 on HB 1941", url: "https://billstatus.ls.state.ms.us/documents/2026/html/cr/HB1941CR_2.htm" },
      { name: "Mississippi Legislature, House vote on HB 1941, February 25, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0510009.pdf" },
      { name: "Mississippi Legislature, Senate vote on HB 1941, March 11, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0650009.pdf" },
      { name: "Mississippi Legislature, House vote on conference report, March 30, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0840017.pdf" },
      { name: "Mississippi Legislature, Senate vote on conference report, March 30, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0840036.pdf" },
      { name: "Sportsmen's Alliance, Mississippi Legislative Session 2026", url: "https://sportsmensalliance.org/news/mississippi-legislative-session-2026/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-29",
    note: "The Wire read the bill's full legislative history, the introduced text, the Senate committee amendment, both conference reports, the version sent to the governor, and all four roll call votes, plus the Sportsmen's Alliance session recap. The editor's note described this bill as authorizing general obligation bonds for the trust fund. That was true of the introduced version, which would have allowed up to $1 million in bonds, issued no later than July 1, 2030. The Senate committee amendment kept the bond section, and the final conference report struck it. The enrolled law contains no bond authority. The Wire could not open the fiscal note linked from the bill history, and web search was unavailable this run, so no news coverage of the bill was read. The Wire did not contact the sponsor or the Outdoor Stewardship board.",
  },
  {
    slug: "virtual-currency-kiosk-consumer-protection-act",
    bill: "HB 1625",
    title: "Mississippi licenses crypto kiosks, bans calling them ATMs and requires fraud warnings",
    officialTitle: "Mississippi Virtual Currency Kiosk Consumer Protection Act",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    effectiveNote: "The on-screen security questions must be running at all kiosks by January 1, 2027.",
    topics: ["Business and jobs","Courts and families","Technology"],
    oneSentence: "Mississippi now requires crypto kiosk operators to hold a money transmitter license, stop calling the machines ATMs, and warn customers about fraud.",
    whatItDoes: [
      "The Mississippi Virtual Currency Kiosk Consumer Protection Act took effect July 1, 2026. A virtual currency kiosk is a stand-alone machine where you put in cash or a card and get bitcoin or another cryptocurrency. Under the act, no one may run one in Mississippi without a license under the Money Transmission Modernization Act, the state law that already regulates money transmitters.",
      "Kiosk operators may not use the words \"automatic teller machine\" or \"ATM\" on any sign or paper, or any other wording meant to make the machine look like a bank. The Commissioner of Banking and Consumer Finance may also reject a name that looks misleading to the public.",
      "Before a first transaction, the machine must show a bold fraud warning that lists common scams and says transactions are irreversible. It must also disclose that crypto is not insured by the FDIC or the NCUA, that prices swing, and that a bond held by the operator may not cover losses.",
    ],
    whyItHappened: [
      "The act targets scams run through bitcoin and cryptocurrency kiosks. The Mississippi and Tennessee credit union association, now called AnchorPoint, wrote that these machines \"are frequently used by scammers to fleece unsuspecting victims, especially elder adults.\"",
      "The bill defines an elder adult as anyone 60 or older. The act's own warning text tells customers that fraud often starts with contact from a stranger, and that scammers pose as banks, law enforcement, romantic partners and relatives in trouble.",
      "The Wire could not find a state estimate of how much money Mississippians have lost at these kiosks. The act's findings section, if it has one, was not in the pages the Wire could read.",
    ],
    whatsBehindIt: [
      "Rep. Aguirre of the House Banking and Financial Services Committee wrote the bill. It passed the House 117 to 0 on February 12, 2026, with one member absent and four present. The Senate passed its own version 52 to 0 on March 10.",
      "The House declined to concur and sent the bill to a conference committee, the panel of House and Senate members who settle differences between the two versions. The House adopted the conference report 114 to 1 on March 30, with Rep. Scott voting no. The Senate adopted it 52 to 0 the same day.",
      "The Wire found no record of organized opposition in the pages it read. The credit union association backed the bill, saying it would cut fraud losses and protect ATM branding. The Wire could not find any statement from a kiosk operator or industry group.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note for this bill. A fiscal note is the Legislature's own estimate of what a bill will cost the state. The link to the note on the Legislature's bill page returned an error.",
      "Kiosk operators must pay the license fees the Money Transmission Modernization Act charges money transmitters. The Wire could not find the dollar amount of those fees in the pages it read.",
      "For a household, the clearest cost is the fee on each transaction. The Senate version capped fees at 20% of a transaction, and the House version at 15%. The Wire could not read the final section of the enrolled bill, so it could not confirm which cap became law.",
    ],
    whatChangesForYou: [
      "If you use a crypto kiosk, expect a longer process. Before the machine takes cash, it must ask every customer, at any age, whether someone is on the phone telling them what to do, and whether the money is going to someone they have never met. A \"yes\" voids the transaction and the operator may not collect a fee.",
      "You are entitled to a receipt showing the amount, every fee, the exchange rate and the Department of Banking and Consumer Finance's name and telephone number. The act says customers may contact the department with questions or complaints. The Wire could not read the final text of the receipt section.",
      "The act sets limits on how much a customer can put in. The House version capped new customers at $1,000 per transaction and $5,000 over 14 days, and existing customers at $7,500. The Wire could not confirm the final figures.",
    ],
    watchFor: [
      "January 1, 2027 is the deadline for every kiosk operator to have the on-screen security questions running. The rest of the act took effect July 1, 2026.",
      "The Department of Banking and Consumer Finance must license kiosk operators and can reject misleading names. The Wire could not find any proposed rules or a list of licensed operators.",
      "The Wire found no lawsuit challenging the act. The Wire also could not find whether any kiosk has shut down in Mississippi since July 1.",
    ],
    sources: [
      { name: "Mississippi Legislature, HB 1625 bill history and status", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/HB/HB1625.xml" },
      { name: "HB 1625 as sent to the governor (full text)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1600-1699/HB1625SG.htm" },
      { name: "HB 1625 as sent to the governor (PDF)", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/HB/1600-1699/HB1625SG.pdf" },
      { name: "Report of Conference Committee on HB 1625", url: "https://billstatus.ls.state.ms.us/documents/2026/html/cr/HB1625CR.htm" },
      { name: "Report of Conference Committee on HB 1625 (PDF)", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/cr/HB1625CR.pdf" },
      { name: "Senate Amendment No. 1 to HB 1625", url: "https://billstatus.ls.state.ms.us/documents/2026/html/sam/Amendment_Report_for_HB1625.htm" },
      { name: "House committee amendment No. 1 to HB 1625", url: "https://billstatus.ls.state.ms.us/documents/2026/html/sam/HB1625_S_Cmte_Amend_01.htm" },
      { name: "HB 1625 as passed the House", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1600-1699/HB1625PS.htm" },
      { name: "HB 1625 committee substitute", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1600-1699/HB1625CS.htm" },
      { name: "HB 1625 as introduced", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1600-1699/HB1625IN.htm" },
      { name: "House vote on HB 1625, February 12, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0380022.pdf" },
      { name: "Senate vote on HB 1625, March 10, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0640008.pdf" },
      { name: "House vote on the conference report, March 30, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0840041.pdf" },
      { name: "Senate vote on the conference report, March 30, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0840029.pdf" },
      { name: "AnchorPoint (Tennessee and Mississippi credit union association), New Mississippi Laws Impacting Credit Unions", url: "https://www.yourleague.org/new-mississippi-laws-impacting-credit-unions-26/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-26",
    note: "This entry rests on the Legislature's own bill file and one credit union trade association post. The Wire read the bill history, the House and Senate vote records, the conference report, the Senate amendment, the House committee amendment, and the introduced, committee substitute and House-passed versions. The Legislature's pages cut off partway through the text, so the Wire could not read the final sections on receipts, transaction limits, refunds and penalties in the version that became law. The fee cap and dollar limits quoted here come from the House and Senate versions, not the enrolled text. The fiscal note link on the bill page returned an error, and the Wire could not find a news report on the bill because web search was unavailable during this run. The Wire did not contact Rep. Aguirre, the Banking and Consumer Finance Department, or any kiosk operator.",
  },
  {
    slug: "keeping-kids-safe-online-act",
    bill: "HB 1224",
    title: "Mississippi requires social media safety classes and bars misleading safety claims",
    officialTitle: "Mississippi Keeping Kids Safe Online Act",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Schools","Technology","Courts and families"],
    oneSentence: "Mississippi now requires social media safety lessons in grades 6 through 12 and bars online services from misleading parents about addictive features.",
    whatItDoes: [
      "The biggest change is a new set of rules for what the law calls covered interactive computer services. That means apps and sites used by minors that have features designed to keep them scrolling, such as infinite scroll, autoplay, push alerts, badges, in-game purchases and appearance filters.",
      "Under Section 11-79-5, those services may not knowingly tell a minor or a parent something false. They may not claim a service is not addictive when it has addictive features, or claim it is safe when evidence shows it is harmful. They also must disclose and warn about the harms.",
      "The law also orders the Mississippi Department of Education to publish internet safety resources online and to build a social media safety curriculum for grades 6 through 12. Parents may opt their child out of the lessons.",
    ],
    whyItHappened: [
      "Lawmakers said they were responding to growing concern about children's safety online. Rep. Joey Hood, the Republican who wrote the bill, said during the February House debate that children and parents have no lobbyists.",
      "The bill followed Mississippi's 2024 Walker Montgomery Protecting Children Online Act, which requires age verification and parental consent on some platforms. The Attorney General's Office told Magnolia Tribune it is defending that law in court and suing several large tech companies.",
      "Magnolia Tribune reported the new law mirrors measures already in effect in New Mexico and California.",
    ],
    whatsBehindIt: [
      "Rep. Hood was the principal author, joined by Reps. Ford (73rd), Mansell, Arnold and Hale. Sen. Angela Hill, a Republican, called it a common sense way to protect children from online predators.",
      "The votes were lopsided. The House passed it 102 to 1 on February 11, 2026, and the Senate passed it 51 to 0 on March 11, according to LegiScan's roll call record. A conference committee settled the differences, and the House adopted that report 95 to 17 on April 1.",
      "The Wire found no organized opposition to this bill in the pages it read. The tech trade group NetChoice has fought the earlier Walker Montgomery Act in federal court, arguing such laws violate the First Amendment and threaten Mississippians' privacy.",
    ],
    whatItCosts: [
      "The Legislature's bill status page lists no fiscal note for HB 1224. A fiscal note is the Legislature's own estimate of what a bill will cost. So the Wire could not find a published price tag for the curriculum or the website resources.",
      "The law puts money at risk for platforms, not households. The Attorney General may seek civil penalties of up to $10,000 per violation, according to Magnolia Tribune and the bill tracker bill-of-wrongs.com.",
      "Parents get a route to court. A parent or guardian may sue a provider whose knowing violation caused a minor's repeated exposure to material harmful to minors, and recover actual damages and attorney's fees, according to bill-of-wrongs.com. The Wire found no dollar estimate of what the law costs the state.",
    ],
    whatChangesForYou: [
      "If you have a child in grades 6 through 12, your school district must post the social media safety materials on its website and tell you they are there. You can opt your child out of the instruction.",
      "Schools must block student access to social media on district internet, except when a teacher directs it for class. Districts must also adopt an internet safety policy that limits students to age-appropriate material.",
      "The Department of Education must publish a guide for families, including video or written help setting up app installation and time limits on a child's device linked to a parent's account.",
    ],
    watchFor: [
      "The State Board of Education voted on October 15, 2026 to begin the rulemaking process for Rule 55.3, an Internet Safety and Social Media Protection Policy for public school districts. That rule sets the minimum each district must put in its local policy.",
      "The Department of Education must still adopt rules under both sections of the law, and the curriculum and family guide must be published on its website. The Wire could not find a deadline for that.",
      "Watch whether NetChoice or another group challenges this law the way it challenged the Walker Montgomery Act. Magnolia Tribune reported the Attorney General is defending that earlier law in federal appeals court.",
    ],
    sources: [
      { name: "Mississippi Legislature Bill Status, HB 1224", url: "https://billstatus.lbo.ms.gov/sessions/2026/measures/HB/1224" },
      { name: "HB 1224 as sent to the governor (full text)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1200-1299/HB1224SG.htm" },
      { name: "Magnolia Tribune, Legislation seeking to keep kids safe online signed into law, April 15, 2026", url: "https://magnoliatribune.com/2026/04/15/legislation-seeking-to-keep-kids-safe-online-signed-into-law" },
      { name: "Magnolia Tribune, From teacher pay to illegal immigration: New laws set to take effect in Mississippi, June 29, 2026", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "Tippah News, Mississippi law requires parental consent for youth on social media, April 16, 2026", url: "https://tippahnews.com/mississippi-news/mississippi-law-requires-parental-consent-for-youth-on-social-media" },
      { name: "Tippah News, Mississippi education board approves online safety policy, December 23, 2026", url: "https://tippahnews.com/mississippi-news/mississippi-education-board-approves-online-safety-policy-appoints-holmes-county-interim-superintendent" },
      { name: "Bill-of-wrongs.com social media bill tracker, Mississippi HB1224", url: "https://bill-of-wrongs.com/bill/95" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-24",
    note: "The Wire read the bill status page, the full text of HB 1224 as sent to the governor, two Magnolia Tribune reports, two Tippah News reports and a bill tracker. LegiScan's bill page and the Department of Education's rule PDF refused the connection, so the vote counts come from LegiScan's search summary and the Rule 55.3 details come from the Tippah News report on the board's December meeting. The Wire could not find a fiscal note, a dollar cost to the state, or any organized opposition to this specific bill. The Wire did not contact Rep. Hood, the Department of Education or NetChoice. One thing readers should know: the bill as introduced would have required parental consent and age verification for minors on social media, and the version that passed does not. The final text instead bars false or misleading safety claims and orders the school curriculum.",
  },
  {
    slug: "small-community-hospital-pilot-con-exemptions",
    bill: "HB 1622",
    title: "Small rural hospitals can skip state approval for new services under pilot",
    officialTitle: "Small Community Hospital Pilot Program",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-03-23",
    effective: "2026-03-23",
    topics: ["Health care","Business and jobs"],
    oneSentence: "About 55 small rural hospitals can skip state certificate of need approval for one or two projects near their main campus, if they apply by June 30, 2027.",
    whatItDoes: [
      "Mississippi requires a certificate of need before a health provider opens a service or makes a costly upgrade. A certificate of need is a state permission slip: the provider must show the service is needed in that area. HB 1622 creates the Small Community Hospital Pilot Program, which lets qualifying hospitals skip that review for certain projects.",
      "A hospital qualifies if it sits in a county with no city over 15,000 people, or in the Delta Public Health Region. Each gets one exemption, or two in the Delta. The exemption covers the main campus and a five-mile radius, and it does not cover clinics off campus or services under a state moratorium.",
      "The law also lets any qualifying hospital open a geriatric psychiatric unit without a certificate of need, and that exemption does not count against its limit. It removes Humphreys and Issaquena counties from certificate of need requirements and lets the state health officer license up to eight dialysis facilities statewide.",
    ],
    whyItHappened: [
      "More than half of Mississippi's rural hospitals are at risk of closing, Mississippi Today reported. Supporters say certificate of need rules stop struggling hospitals from adding services that bring in money.",
      "The rules also slow projects down. Sen. Hob Bryan, an Amory Democrat, chairs the Senate Public Health and Welfare Committee. He said there has been only one case in which a party won a certificate of need appeal, but many appeals have held up the process anyway.",
      "The law also re-enacts long-standing moratoriums on new nursing home beds and home health agencies, according to a Mississippi Center for Public Policy paper. A moratorium is a flat ban on new licenses for a service.",
    ],
    whatsBehindIt: [
      "Rep. Sam Creekmore, the New Albany Republican who chairs the House Public Health and Human Services Committee, sponsored the bill. He told Mississippi Today he drafted it to give rural hospitals more flexibility, \"hopefully making them more profitable, and providing better health care services at the same time.\"",
      "The House passed it 121 to 1. Rep. Missy McGee, a Hattiesburg Republican who chairs the House Medicaid Committee, cast the only no vote. She said the bill was broad and worried it was \"blowing the whole (certificate of need) open in our state.\"",
      "Americans for Prosperity-Mississippi, which wants certificate of need laws repealed outright, praised the bill and thanked Creekmore. The Mississippi Center for Public Policy, which has campaigned for repeal, called it \"the more transformative\" of the session's two health bills. The Wire could not find a group that publicly opposed it.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note for HB 1622. A fiscal note is the Legislature's own estimate of what a bill will cost. The state health department's FAQ lists a $1,500 processing fee for each exemption application, paid to the department, and says an application is not processed until the fee arrives.",
      "The bigger cost falls on whoever appeals a certificate of need decision and loses. Under the law, that party must pay the winning applicant's attorneys' fees, consultant costs and related expenses, the Mississippi Center for Public Policy wrote.",
      "The Wire could not find an estimate of what the exemptions save a hospital. The law does not change what a patient pays.",
    ],
    whatChangesForYou: [
      "If you live near a small rural hospital, that hospital may soon offer a service it could not add before, such as a geriatric psychiatric unit or, for up to eight hospitals, outpatient dialysis. The health department says a certificate of need exemption does not by itself let a hospital bill Medicare or Medicaid.",
      "The health department posts notice of each exemption application on its website within five business days of receiving it, so you can see what a hospital near you is asking to do. The department says it reviews a complete application within 45 days.",
      "Hospitals must apply by June 30, 2027, or lose the chance. The department's Office of Health Planning and Resource Development takes questions at 601-364-5789 and hprd@msdh.ms.gov.",
    ],
    watchFor: [
      "The application deadline is June 30, 2027. The health department says it will start awarding dialysis exemptions 45 days after July 1, 2026, and will judge all complete applications filed by August 15, 2026 together. No more than two dialysis exemptions go to each of the four public health regions.",
      "The law directs the health department to review and report by December 1, 2026, and each December 1 after that, according to a bill summary. The Wire could not read the bill text to confirm the report's contents.",
      "The law makes the state health officer's decision to license a dialysis facility or geriatric psychiatric unit final and not subject to judicial review, the Mississippi Center for Public Policy wrote. The Wire could not find a lawsuit challenging HB 1622.",
    ],
    sources: [
      { name: "Mississippi State Department of Health, Small Community Hospital Pilot Program FAQ", url: "https://msdh.ms.gov/resources/media/21924.pdf" },
      { name: "Mississippi Center for Public Policy, Certificate of Need Reform: HB3 and HB1622", url: "https://mspolicy.org/Certificate-of-Need-Impact.pdf" },
      { name: "Phelps Dunbar, Mississippi Small Community Hospital Pilot Program Delivers CON Flexibility", url: "https://www.phelps.com/insights/mississippi-small-community-hospital-pilot-program-delivers-con-flexibility.html" },
      { name: "DeSoto County News, Mississippi governor signs law to ease rural hospital service expansions", url: "https://desotocountynews.com/mississippi-news/mississippi-governor-signs-law-to-ease-rural-hospital-service-expansions/" },
      { name: "Tippah News, Mississippi lawmakers send bill to governor easing approvals for rural hospitals", url: "https://tippahnews.com/mississippi-news/mississippi-lawmakers-send-bill-to-governor-easing-approvals-for-rural-hospitals" },
      { name: "OurTupelo (Mississippi Today), Governor signs bill for hospital improvements as lawmakers work to boost rural facilities", url: "https://ourtupelo.com/governor-signs-bill-for-hospital-improvements-as-lawmakers-work-to-boost-rural-facilities/" },
      { name: "SuperTalk Mississippi, Bill reforming Mississippi's CON laws heads to governor's desk with unanimous support", url: "https://www.supertalk.fm/bill-reforming-mississippis-con-laws-heads-to-governors-desk-with-unanimous-support" },
      { name: "Americans for Prosperity-Mississippi, statement on HB 1622", url: "https://americansforprosperity.org/press-release/afp-mississippi-applauds-lawmakers-for-advancing-rural-hospital-reform-calls-on-gov-reeves-to-sign-hb-1622" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-23",
    note: "The Wire read the state health department's five-page FAQ on the pilot, a Mississippi Center for Public Policy paper on HB 3 and HB 1622, a Phelps Dunbar law firm summary, and news reports from Mississippi Today (through OurTupelo and Tippah News), DeSoto County News and SuperTalk. The policyrisk.com page the desk sent returned a 403 error, and the Wire could not open the bill text on LegiScan or BillTrack50, so the vote counts and the December 1 report language come from news coverage and a bill summary rather than the enrolled bill. The 121 to 1 House vote is from Mississippi Today's Feb. 5 story on the House-passed version; the Wire could not find a separate Senate vote tally for the final version. The Wire did not contact Creekmore, McGee, Bryan or the health department.",
  },
  {
    slug: "childrens-promise-act-tax-credit-expansion",
    bill: "HB 1944",
    title: "Mississippi adds $6 million in tax credits for special purpose schools",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-01-01",
    topics: ["Taxes and budget","Schools"],
    oneSentence: "Mississippi adds $6 million a year in tax credits for donations to nonprofit schools serving students with disabilities, raising the Children's Promise Act cap to $24 million.",
    whatItDoes: [
      "The Children's Promise Act lets people who donate to certain charities cut their state taxes dollar for dollar. A tax credit subtracts from the tax bill itself, unlike a deduction, which only shrinks the income being taxed. The old law handed out $18 million a year in credits, split evenly: $9 million for foster care groups and $9 million for private schools.",
      "HB 1944 pulls special purpose schools out of that second bucket and gives them their own pot of up to $6 million. A special purpose school is a nonprofit school organized to serve students with physical, intellectual, developmental or emotional disabilities, according to the Department of Revenue.",
      "Foster care groups keep $9 million, other private schools keep $9 million, and the total rises to $24 million starting in 2027. Credits nobody claims by October 1 can now move to the other category.",
    ],
    whyItHappened: [
      "House Ways and Means Chairman Trey Lamar, a Republican from Senatobia, has pushed to grow this program for years. Mississippi Today reported that his attempts to raise the cap substantially failed in 2023, 2024 and 2025. This was the first time money was added since 2022.",
      "The 2026 session was dominated by a fight over school choice. House Speaker Jason White made it the House's top priority, and the Senate killed his sweeping education package. Mississippi Today reported that the only school choice measure headed to the governor's desk was this tax credit increase.",
      "Supporters say the credits steer private money to schools and charities that serve children the state does not reach. Opponents say the program is an indirect way for the state to send tax dollars to private schools.",
    ],
    whatsBehindIt: [
      "Lamar filed the bill on February 16, 2026. The House passed it 80 to 35 on February 25, according to The Parents' Campaign. The Senate rewrote it and passed it on March 17, with 17 senators voting no, Magnolia Tribune reported.",
      "Sen. David Blount offered an amendment to send the existing private school credits to special purpose schools instead of adding $6 million. It failed 24 to 26, with two senators voting present. Sen. Daniel Sparks, who handled the bill, said he would welcome more discussion in conference.",
      "The Parents' Campaign said House members were told the credits work like a church donation. It argued a $5,000 church gift saves a donor about $220, while a $5,000 credit donation saves $5,000. The Wire could not find a fiscal note for the bill.",
    ],
    whatItCosts: [
      "The state collects less tax money. The cap goes from $18 million to $24 million, so up to $6 million more a year in credits can be claimed starting in 2027. The Wire could not find a fiscal note putting a number on the cost.",
      "The Wire could not find a published estimate of what this costs an individual household. The money comes out of the state general fund, which also pays for public schools, Medicaid and roads.",
      "The Parents' Campaign and TPCREF both argue $20 million a year for private schools is about what it would cost to give every assistant teacher a $2,000 raise. Assistant teachers got a $2,000 raise this session anyway, under SB 2103.",
    ],
    whatChangesForYou: [
      "Most households will see no change in their own taxes. The credits go to businesses and sole proprietors against state income tax, and to individual taxpayers against local property taxes on real estate. A donor can use credits worth up to 50% of their state tax liability and up to 50% of their property tax bill.",
      "If you donate to a special purpose school, that school now has its own $6 million pool, so your donation is more likely to qualify for a credit. Unused credits can be carried forward for five years.",
      "If you give to a foster care organization, your pool stays at $9 million. But credits left unclaimed by October 1 can now be shifted to the other category.",
    ],
    jackson: [
      "TPCREF listed Magnolia Speech School, which it places in Jackson, among the private schools that received the maximum per-school amount in 2025. Jackson Academy also appeared on that list.",
    ],
    watchFor: [
      "The higher $24 million cap starts with calendar year 2027, so the first year to watch is the 2027 credit cycle. The Department of Revenue allocates credits as applications come in, and private school credits have been claimed within minutes in past years.",
      "The Department of Revenue must certify which schools qualify as special purpose schools. Its 2026 legislation page says the bill sets annual limits on credits allocated, but the Wire could not open that page.",
      "The Wire found no lawsuit challenging the law. The 2027 session is the last of the current four-year term, and school choice groups have said they will try again.",
    ],
    sources: [
      { name: "Mississippi Legislature, HB 1944 as passed the House", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1900-1999/HB1944PS.htm" },
      { name: "Mississippi Professional Educators, 2026 bill tracker", url: "https://cdn.ymaws.com/www.mpe.org/resource/resmgr/pdf/2026/final.billtracker.041526.pdf" },
      { name: "Mississippi First, 2026 legislative session review", url: "https://www.mississippifirst.org/2026-legislative-session-review/" },
      { name: "Mississippi First, House Bill 1944 tracker page", url: "https://www.mississippifirst.org/legislative_tracker/house-bill-1944" },
      { name: "Mississippi Today via DeSoto County News, Legislature votes to add $6M to private school tax credit program", url: "https://desotocountynews.com/mississippi-news/legislature-votes-to-add-6m-to-private-school-tax-credit-program" },
      { name: "Mississippi Today via DeSoto County News, What lived and died in the 2026 Mississippi legislative session", url: "https://desotocountynews.com/mississippi-news/what-lived-and-died-in-the-2026-mississippi-legislative-session/" },
      { name: "The Parents' Campaign, Private School Funding Bill Passes House", url: "https://msparentscampaign.org/private-school-funding-bill-passes-house-call-senators" },
      { name: "The Parents' Campaign, See How Your Senator Voted on Funding for Private Schools", url: "https://msparentscampaign.org/see-how-your-senator-voted-on-funding-for-private-schools" },
      { name: "TPCREF, HB 1944 Private School Funding analysis", url: "https://tpcref.org/legislative-analysis/hb-1944-private-school-funding" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-22",
    note: "The Wire read the House-passed text of HB 1944, the Mississippi Professional Educators tracker, Mississippi First's session review and tracker page, two Mississippi Today stories republished by DeSoto County News, two Parents' Campaign posts and TPCREF's analysis. The Mississippi Department of Revenue's 2026 legislation page, the Magnolia Tribune story and the Star-Herald copy returned errors, so the Wire relied on search excerpts for the Senate vote and the per-school caps. The enrolled version of the bill could not be read, and the Wire could not find a fiscal note. The Wire did not contact Rep. Lamar, Sen. Sparks or the Department of Revenue. TPCREF and The Parents' Campaign oppose the program, so their cost comparisons are their own.",
  },
  {
    slug: "driver-license-sex-at-birth-immigration-status",
    bill: "SB 2322",
    title: "Mississippi licenses must show sex at birth, and some out-of-state licenses are void",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Transportation","Courts and families","Local government"],
    oneSentence: "Mississippi licenses must show the sex recorded at birth, noncitizens need proof of lawful presence, and some out-of-state licenses are void here.",
    whatItDoes: [
      "The biggest change is on the card itself. Any new, renewed or duplicate Mississippi driver's license, temporary permit or commercial license must show the sex the holder was determined to have at birth, according to the bill. The old law let the Department of Public Safety set the form of the license and did not require that marker.",
      "The bill allows only three corrections to that marker: a scrivener's error, a misidentification at birth caused by a verifiable disorder of sex development, or fixing a license someone had already changed.",
      "The bill also says the commissioner may issue a license to a noncitizen or someone without a Social Security number only if the person is lawfully present. That license must carry a designation that the holder is not a U.S. citizen and must expire the day the person is no longer lawfully present. A license from another state issued to someone who could not prove lawful presence is invalid in Mississippi.",
    ],
    whyItHappened: [
      "Sen. Angela Hill, a Republican from Picayune who wrote the bill, told Magnolia Tribune the state was codifying what the Department of Public Safety had already been doing in 2026 to remove illegal drivers from the roads. She said those efforts produced some 400 interactions.",
      "\"It's all common sense,\" Hill said. \"Too many people who can't speak English or read road signs have caused death and injury on the highways across the country, even in Mississippi.\"",
      "The House rewrote the Senate's narrower bill on March 10 with a strike-all amendment, a move that replaces a bill's whole text. Rep. Joey Hood, a Republican, said the aim was to void the license of anyone in the country illegally, whichever state issued it, and to send them to federal immigration agents.",
    ],
    whatsBehindIt: [
      "Republicans backed the bill and Democrats opposed it, mostly along party lines. The conference report, the final compromise between the two chambers, passed the Senate 29 to 16 and the House 76 to 38, Magnolia Tribune reported. Sen. Chad McMahan of Guntown is the cosponsor.",
      "Hood told the House the bill would not touch people here legally, and that officers could write a citation instead of calling immigration agents. Sen. David Blount, a Democrat, said licenses legal elsewhere would stop being recognized here, creating confusion for drivers and police.",
      "The ACLU of Mississippi opposes the bill. Its policy manager, Lydia Grizzell, told Magnolia Tribune a routine traffic stop can now escalate into immigration enforcement, and that fear could push people away from licensing and insurance. Sen. Rod Hickman, a Democrat, wrote in Mississippi Today that the sex marker provision \"does not make a single Mississippian safer.\" McMahan said on Facebook that accurate licenses matter because \"it can be a matter of life and death as to whether a physician knows a person's proper sex.\"",
    ],
    whatItCosts: [
      "The Wire could not find a published cost estimate for this bill. The Legislature's own fiscal note, which is its estimate of what a bill will cost, is listed in the bill's history file, but the link returned an error when the Wire tried to open it.",
      "The bill itself carries no appropriation, meaning no money set aside by the Legislature, and no fee for the new sex marker. It does direct the Department of Public Safety to write rules to carry it out.",
      "A driver cited under the bill is charged with driving without a license under Section 63-1-41. The Wire could not find the penalty for that charge in the pages it read, and the bill sets no fine of its own.",
    ],
    whatChangesForYou: [
      "If your Mississippi license comes up for renewal, the sex printed on it will match what was recorded at birth. Someone who changed that marker earlier would have it changed back, unless one of the three exceptions applies.",
      "A noncitizen applying for a Mississippi license will need proof of lawful presence. The card will say the holder is not a U.S. citizen and will expire when that lawful presence ends.",
      "If a police officer stops you holding an out-of-state license issued without proof of lawful presence, the bill says the officer shall cite you and refer you to U.S. Immigration and Customs Enforcement. The same referral applies to a justice court judge, a license examiner or a Department of Public Safety employee who encounters that license. Separately, the bill keeps the veteran \"Vet\" marker and requires a Social Security number on file, cross-referenced to the license number.",
    ],
    watchFor: [
      "The law took effect July 1, 2026, and the Department of Public Safety is directed to adopt rules to implement it. The Wire could not find those rules.",
      "The ACLU of Mississippi would not say whether it will sue. Magnolia Tribune reported that some of the session's immigration laws are expected to face legal challenges.",
      "The bill has a severability clause, meaning the rest of the law stays in force if one part is struck down. The Wire could not find a lawsuit filed over this law as of December 19, 2026.",
    ],
    sources: [
      { name: "Mississippi Legislature, SB 2322 as sent to governor", url: "https://billstatus.ls.state.ms.us/documents/2026/html/SB/2300-2399/SB2322SG.htm" },
      { name: "Mississippi Legislature, SB 2322 as introduced", url: "https://billstatus.ls.state.ms.us/documents/2026/html/SB/2300-2399/SB2322IN.htm" },
      { name: "Mississippi Legislature, SB 2322 history file", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/SB/SB2322.xml" },
      { name: "Magnolia Tribune, Mississippi addresses biological sex, immigration status on driver's licenses", url: "https://magnoliatribune.com/2026/04/13/mississippi-addresses-biological-sex-immigration-status-on-drivers-licenses" },
      { name: "Magnolia Tribune, New Mississippi laws aimed at curbing illegal immigration could face challenges from ACLU", url: "https://magnoliatribune.com/2026/04/15/new-mississippi-laws-aimed-at-curbing-illegal-immigration-could-face-challenges-from-aclu" },
      { name: "Magnolia Tribune, House wants to crack down on illegal immigration drivers", url: "https://magnoliatribune.com/2026/03/11/house-wants-to-crack-down-on-illegal-immigration-drivers" },
      { name: "ACLU of Mississippi, SB 2322", url: "https://www.aclu-ms.org/legislation/sb-2322" },
      { name: "The Advocate, Mississippi passes restrictive transgender driver's license law", url: "https://www.advocate.com/mississippi-transgender-drivers-licenses" },
      { name: "Bill Sponsor, Mississippi Senate Bill 2322 (2026)", url: "https://www.billsponsor.com/bills/801251/mississippi-senate-bill-2322-session-2026" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-19",
    note: "The Wire read the bill text as introduced and as sent to governor, the Legislature's history file, and reporting from Magnolia Tribune, the ACLU of Mississippi, The Advocate and a bill-tracking site. Both pages the editor supplied, the policyrisk.com entry and the Star-Herald copy of the Magnolia Tribune story, refused the connection, so the Wire used the Tribune's original. The fiscal note link in the history file returned an error, so the Wire could not report a cost estimate. The Wire did not contact Sen. Hill, the Department of Public Safety or the ACLU. The Wire could not find a lawsuit over this law, and the ACLU would not say whether one is coming.",
  },
  {
    slug: "employer-child-care-stipend-tax-credit",
    bill: "SB 2867",
    title: "Employers get a bigger, capped tax break for paying workers' child care",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Taxes and budget","Business and jobs","Courts and families"],
    oneSentence: "Mississippi now lets an employer claim a tax credit of up to $3,000 per child for paying at least $2,000 toward an employee's child care.",
    whatItDoes: [
      "The law rewrites an existing break called the Child Care Business Tax Credit. An employer that pays at least $2,000 per child, straight to a licensed or registered Mississippi child care provider, can claim a credit equal to 50% of what it spent. The credit is capped at $3,000 per year for each child of a participating employee.",
      "Before this law, the bill says, an employer had to put up at least $6,000 per child to qualify. The bill also tightens the paperwork: the employer must certify to the Department of Revenue the names of the employees, the amount paid for each, and the provider's federal identification number and state license or registration number.",
      "A credit is not a check. It reduces what a business owes in state income tax, dollar for dollar. Any unused credit can be carried forward for five years, and the bill says it is not refundable after that.",
    ],
    whyItHappened: [
      "Almost nobody used the old credit. A survey by the Mississippi Economic Council found that less than 3% of Mississippi businesses were taking advantage of it and other child care incentives, Mississippi Today reported in April 2025.",
      "Business groups said the $6,000 threshold was the problem. Scott Waller, president and CEO of the Mississippi Economic Council, told a Senate study committee that child care does not cost $6,000 in some parts of the state, so the minimum was unrealistic for many employers, WJTV reported. He asked lawmakers to lower it to $2,000 per child.",
      "The Mississippi Early Learning Alliance, an early childhood advocacy group, said the credit also stayed hard to use because of paperwork, not lack of interest. It called the 2026 changes a collaboration between business and early childhood groups.",
    ],
    whatsBehindIt: [
      "Sen. Nicole Boyd, a Republican, filed the bill, and it went to the Senate Finance Committee. The Senate passed it with a committee substitute on February 25, 2026, according to Mississippi First, which tracks education bills. The House sent it to conference, the step where the two chambers settle their differences, and both chambers sent it to the governor by the end of March.",
      "The substitute added the $1 million statewide cap, which was not in the bill as introduced. Mississippi First noted that the cap, and the $3,000 per-child ceiling, may limit the credit's effect for employers and families.",
      "The Wire could not find recorded vote counts for either chamber, and could not find any organized opposition. A companion House bill, HB 4039, also proposed lowering the stipend threshold to $2,000.",
    ],
    whatItCosts: [
      "The state's cost is capped by the bill itself: no more than $1 million in credits may be allocated in a calendar year. That is the ceiling on what the state can lose in tax collections, not a projection of what it will lose.",
      "The Wire could not find a fiscal note for this bill, so it could not find an official estimate of the actual revenue loss.",
      "For a business, the math is simple. Pay $2,000 toward one child's care and the credit is $1,000. Pay $6,000 and the credit is $3,000, the maximum. The state pays half the bill up to that ceiling, and the employer pays the rest.",
    ],
    whatChangesForYou: [
      "Nothing changes unless your employer offers the benefit. The law gives a break to the business, not to you, and the money moves from your employer to your child care provider, not to you.",
      "If your employer does participate, it must pay a licensed or registered Mississippi provider directly, during your working hours. Ask whether the provider is licensed or registered with the State Department of Health, because the bill requires the employer to report that license or registration number to the Department of Revenue.",
      "The credit covers children 12 and younger at licensed or registered programs. The bill also lists older children and adult dependents in some settings, which the Department of Revenue certifies.",
    ],
    jackson: [
      "The Mississippi Early Learning Alliance, which pushed for the change and published recommendations on running the credit, is based in Jackson. Its April 2026 report recommends a centralized third-party administrator to handle enrollment, payments and compliance, and points to Michigan's Tri-Share Child Care Program as a model.",
    ],
    watchFor: [
      "The credit applies to tax years beginning July 1, 2026, so the first claims would show up on returns filed in 2027. Watch whether employers actually sign up, and whether the $1 million cap is reached.",
      "The Mississippi Early Learning Alliance recommended that the state hire a third-party administrator to run the paperwork. The Wire found no sign that lawmakers have acted on that.",
      "Lawmakers did not renew the state's $15 million for the Child Care Payment Program, the voucher program for low-income families, Mississippi First reported. About 20,000 households were on that waitlist, Mississippi Today reported in March 2026.",
    ],
    sources: [
      { name: "SB 2867 as sent to the governor, Mississippi Legislature", url: "https://billstatus.ls.state.ms.us/documents/2026/html/SB/2800-2899/SB2867SG.htm" },
      { name: "Magnolia Tribune, new laws taking effect July 1, 2026", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "Mississippi First legislative tracker, Senate Bill 2867", url: "https://www.mississippifirst.org/legislative_tracker/house-bill-2867" },
      { name: "Mississippi First, 2026 legislative session review", url: "https://www.mississippifirst.org/2026-legislative-session-review" },
      { name: "Mississippi First, legislative updates week of February 23, 2026", url: "https://www.mississippifirst.org/legislative-updates-week-of-february-23" },
      { name: "Mississippi Early Learning Alliance, recommendations on the updated child care tax credit", url: "https://msearlylearning.org/mela-publishes-new-recommendations-to-help-employers-access-updated-child-care-tax-credit" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-16",
    note: "The Wire read the bill text as sent to the governor, the Mississippi First tracker and weekly updates, the Mississippi Early Learning Alliance release, and Magnolia Tribune's list of laws taking effect July 1. LegiScan and WJTV both refused the Wire's automated reader, so the vote counts and the WJTV quotes come from search results rather than pages the Wire opened in full. The Wire could not find a fiscal note, could not find recorded vote totals for either chamber, and did not contact Sen. Boyd or the Department of Revenue. The Wire also could not find any organized opposition to the bill.",
  },
  {
    slug: "university-faculty-pay-raise-appropriation",
    bill: "SB 3053",
    title: "Mississippi's university budget sets aside $2,000 raises for professors",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-09",
    effective: "2026-07-01",
    effectiveNote: "The money covers the budget year that began July 1, 2026 and ends June 30, 2027.",
    topics: ["Schools","Taxes and budget","Business and jobs"],
    oneSentence: "Mississippi's budget for its eight public universities includes about $12 million for $2,000 raises for professors and adjunct professors.",
    whatItDoes: [
      "SB 3053 is the yearly budget bill for the Board of Trustees of State Institutions of Higher Learning, the board that runs Mississippi's eight public universities. It sends $379,154,701 from the state's general fund, the main pot of state tax money, to the board for the budget year that began July 1, 2026.",
      "The change readers will notice is the raise. The bill sets aside money for a $2,000 salary increase for professors and adjunct professors, according to the Mississippi Professional Educators' summary of bills passed in 2026. Adjuncts are part-time instructors paid by the course.",
      "The bill does not order each campus to hand out exactly $2,000. John Pearce, the board's senior associate commissioner for finance, told the board the raises are at the discretion of each university's leader and can be prorated for an adjunct teaching a single class, Magnolia Tribune reported.",
    ],
    whyItHappened: [
      "Mississippi's public university faculty have fallen behind pay in nearby states. Pearce told the board that in the Southeast, four-year faculty average $26,000 more than Mississippi's, and that the board has asked for salary increases since 2019, Magnolia Tribune reported.",
      "Sen. Dennis DeBar, a Republican from Leakesville who chairs the Senate Education Committee, made the retention case. He said stagnant professor pay pushes faculty down into K-12 teaching, according to Mississippi Today.",
    ],
    whatsBehindIt: [
      "Sen. Briggs Hopson, the Senate Appropriations chairman, filed the bill with six co-sponsors: DeBar, Rita Potts Parks, Nicole Boyd, Albert Butler, Scott DeLano and Benjamin Suber. The Senate passed its version on February 19, 2026, and the Clarion Ledger reported the Senate's higher education package totaled nearly $4.8 billion.",
      "The House was cooler on the idea. The Clarion Ledger reported in February that it was unclear whether the House, which had passed a teacher raise but not professor salaries, would go along. The two chambers settled the difference in a conference committee, a small group of lawmakers from each chamber who work out disagreements.",
      "The conference report passed both chambers on March 29, 2026. The Senate roll call shows 49 yes votes, no no votes and two senators not voting, Derrick T. Simmons and Juan Barnett. The Wire could not find a recorded House vote count.",
    ],
    whatItCosts: [
      "The raise pool is about $12 million. Magnolia Tribune reported the Legislature provided $12 million for the $2,000 raises, and Pearce described the state's $16 million share of the universities' budget growth as \"primarily for $2,000 faculty raises.\"",
      "The state pays, through the general fund and the Education Enhancement Fund, which is fed by sales and use tax money. The bill directs $72,873,070 of Education Enhancement Funds to campus support.",
      "For a household, the direct effect is on families with a professor: $2,000 a year before taxes, and less for an adjunct teaching one course. The Wire could not find a published per-student or per-household cost.",
    ],
    whatChangesForYou: [
      "If you teach at one of the eight universities, the raise is not automatic. Your campus leader decides whether to award it and how much, so the place to ask is your department or provost's office. The Wire found no published deadline for those decisions.",
      "If you are a student or parent, the same spring the board approved the raises it also approved tuition increases at four universities and the University of Mississippi Medical Center. Jackson State went up $198 to $9,408, Mississippi State $391 to $10,845, Ole Miss $288 to $10,278 and Southern Miss $400 to $10,684, Magnolia Tribune reported.",
      "The board also approved a $120 capital improvement fee at Jackson State and a $300 technology fee at Mississippi University for Women. Pearce said campuses must disclose fees alongside advertised tuition.",
    ],
    jackson: [
      "Jackson State University is one of the eight universities covered. The bill sends JSU $651,000 from the Ayers Endowment interest fund, money the courts set aside in the Ayers desegregation case, and $485,000 for the JSU E-Learning Center.",
      "The University of Mississippi Medical Center in Jackson is not funded by this bill. Magnolia Tribune reported UMMC's total budget is $2.58 billion, with $224.7 million from appropriations.",
    ],
    watchFor: [
      "The next budget year. Pearce told the board the system will ask for $129 million more for fiscal year 2028. Whether the $2,000 becomes permanent or stays a one-year add-on is the question to watch.",
      "Campus decisions. Each university's leader chooses whether to award the full $2,000, so faculty pay stubs and board minutes are the record to check.",
      "The 2027 regular session, which starts in January, when the higher education budget comes back up. The Wire found no lawsuit challenging the bill.",
    ],
    sources: [
      { name: "Mississippi Legislature, SB 3053 as sent to the governor", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/SB/3000-3099/SB3053SG.pdf" },
      { name: "Mississippi Legislature, SB 3053 as passed the Senate", url: "https://billstatus.ls.state.ms.us/documents/2026/html/SB/3000-3099/SB3053PS.htm" },
      { name: "Mississippi Professional Educators, 2026 bill tracker (final)", url: "https://cdn.ymaws.com/www.mpe.org/resource/resmgr/pdf/2026/final.billtracker.041526.pdf" },
      { name: "Magnolia Tribune, new laws taking effect July 1, 2026", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "Magnolia Tribune, IHL board approves tuition and fee increases", url: "https://magnoliatribune.com/2026/04/16/ihl-board-approves-tuition-fee-room-rate-increases-at-mississippi-universities" },
      { name: "Magnolia Tribune, university budget rises 14%", url: "https://magnoliatribune.com/2026/06/18/budget-for-mississippi-universities-increases-14-now-up-to-nearly-6-7-billion" },
      { name: "Magnolia Tribune, K-12 education budget adopted", url: "https://magnoliatribune.com/2026/03/30/mississippi-lawmakers-adopt-increased-k-12-public-education-budget-even-as-student-totals-decline" },
      { name: "Clarion Ledger, Senate approves higher education funding", url: "https://www.clarionledger.com/story/news/politics/2026/02/23/mississippi-senate-passes-billions-for-higher-education-funding/88736498007" },
      { name: "Bill Sponsor, SB 3053 actions and Senate roll call", url: "https://www.billsponsor.com/bills/847633/mississippi-senate-bill-3053-session-2026" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-12",
    note: "The Wire read the bill text as sent to the governor and as passed the Senate, the Mississippi Professional Educators' final 2026 bill tracker, and reporting from Magnolia Tribune and the Clarion Ledger. The editor's note said SB 3063 covers community college faculty; the MPE tracker confirms that, describing a separate $2,000 increase for professors and adjuncts at each community and junior college, and Magnolia Tribune's June 29 roundup pairs the two bills. The Wire could not open the Legislature's billstatus history pages, LegiScan, BillTrack50 or the MPE legislative update, all of which refused automated readers, so the vote counts and the $12 million figure come from secondary sources. A BillTrack50 summary visible only in search results cited $12,013,848 from the Education Enhancement Fund, which the Wire could not verify on a page it read. The Wire did not contact Hopson, DeBar, the Institutions of Higher Learning or any university, and found no fiscal note or lawsuit.",
  },
  {
    slug: "driver-education-required-first-license",
    bill: "SB 2695",
    title: "Mississippi now requires driver's ed in every high school, and for every new license",
    session: "2024 Regular Session",
    becameLaw: "signed",
    signedOn: "2024-05-10",
    effective: "2026-07-01",
    effectiveNote: "Schools must offer the course starting with the 2026-2027 school year; the course requirement for a first regular license starts July 1, 2027.",
    topics: ["Schools","Transportation"],
    oneSentence: "Every Mississippi high school must now offer driver's education, and starting July 1, 2027, anyone getting a first license must finish a certified course.",
    whatItDoes: [
      "The biggest change: every school district with grades 9 through 12 must set up and keep a driver education and training program, beginning with the 2026-2027 school year. Before this, state law said districts \"may, in its discretion\" offer one, according to the bill text. The course is not required to graduate, the Mississippi Department of Education's Brian McGairty told the Mississippi Free Press.",
      "The second change lands a year later. Beginning July 1, 2027, the Department of Public Safety may not issue a first driver's license to anyone who has not completed a course certified by the State Board of Education or DPS, the bill says. That covers adults getting their first license, not just teenagers. Teens under 18 can still get a learner's permit.",
      "The bill sets the class time: at least 24 hours in a classroom and at least 6 hours behind the wheel. Lessons must cover distracted driving, alcohol and drug safety, litter laws, organ donation, and how to act during a traffic stop. Students can start at age 14 and do not need a permit while an instructor supervises them.",
    ],
    whyItHappened: [
      "Mississippi has been first or second in the nation for teen traffic deaths for about 30 years, Public Safety Commissioner Sean Tindell said in a video the Mississippi Free Press described. \"That's unacceptable,\" he said. Tindell told WDAM the state has been \"number one in the nation for nearly 20-30 years on teenage fatalities on our roadways.\"",
      "The road test is the other half of the story. Mississippi suspended road tests during COVID-19 and never brought them back, the Mississippi Free Press reported. New drivers took a written test, held a permit a year, and turned in a parent's affidavit saying they had practiced 50 hours.",
    ],
    whatsBehindIt: [
      "Sen. Dennis DeBar, a Republican from Leakesville who chairs the Senate Education Committee, filed the bill with Sen. Sarita Simmons and Sen. Jeff Tate. Tindell, the public safety commissioner, pushed for it, telling the Mississippi Free Press he encouraged legislators to pass it.",
      "The Wire found no organized opposition in the pages it read. The concerns that did surface were about money and access, not the goal. McGairty told the Mississippi Free Press the law only requires a school to offer the course. He said a school could offer one class to 21 kids, a small number next to the 32,000 sophomores starting in 2026-2027.",
      "The Wire could not find roll call vote counts for SB 2695 in the pages it read. The Legislature's own bill history shows the bill was approved by Gov. Tate Reeves on May 10, 2024.",
    ],
    whatItCosts: [
      "The state has not paid for this yet. The Department of Education asked for about $30 million, mostly for driving simulators, and McGairty said those requests \"have yet to be funded.\" The bill ordered a budget and fiscal report to the Legislature by July 1, 2025; the Wire could not find that report.",
      "Simulators cost more than $10,000 per unit, McGairty said. Districts that cannot buy them must find another way to get students behind the wheel.",
      "For a family, the cost depends on whether a school seat is available. A Madison driving school, Road Ready w Eddie, lists $400 for an online course plus 6 hours of driving, or $149.99 for the course alone. The Wire could not find a state-set price for private courses.",
    ],
    whatChangesForYou: [
      "If your teen is in high school this year, the school must offer driver's education, but it may be one class with limited seats. Ask the counselor whether your child can enroll and whether the school uses simulators to cover the behind-the-wheel hours.",
      "If you or your child will get a first Mississippi license on or after July 1, 2027, you will need a certificate of completion from a DPS-certified or MDE-certified instructor. The Driver Service Bureau's website says the same. Keep the certificate; the school sends a copy to DPS.",
      "Since July 1, 2026, a hardship license also requires driver's education from a certified instructor, the Driver Service Bureau says. The Wire could not confirm from DPS's own pages whether a road test is being given again; DPS pages refused the Wire's automated requests, and a third-party guide reviewed in October 2026 said the regular road test is still waived.",
    ],
    watchFor: [
      "July 1, 2027 is the date the course becomes a condition of a first regular license. Families planning a license after that date should start the course early.",
      "The Department of Education says it will roll out a revised curriculum in fall 2026, with a Highway Patrol trooper teaching the traffic-stop lesson in every course.",
      "Money is the open question. McGairty said MDE will keep asking the Legislature for the roughly $30 million in the 2027 session. The Wire's read: whether lawmakers fund simulators and instructors will decide how many students get a school seat and how many families pay a private school instead.",
    ],
    sources: [
      { name: "Mississippi Legislature, SB 2695 as sent to governor (2024)", url: "https://billstatus.ls.state.ms.us/documents/2024/html/SB/2600-2699/SB2695SG.htm" },
      { name: "Mississippi Legislature, Sen. DeBar 2024 bill list showing SB 2695 approved by governor May 10, 2024", url: "https://billstatus.ls.state.ms.us/2024/pdf/Senate_authors/DeBar.xml" },
      { name: "Mississippi Department of Education EdUpdate, driver education instructor workshop", url: "https://msachieves.mdek12.org/superintendents-driver-education-instructor-workshop-offered-feb-9-13" },
      { name: "Mississippi Free Press, Driver's Ed Now Required in All Mississippi Schools", url: "https://www.mississippifreepress.org/mississippi-now-requires-drivers-education-in-all-schools-but-funding-gaps-leave-districts-scrambling" },
      { name: "Magnolia Tribune, Driver's education to become mandatory in all Mississippi schools", url: "https://magnoliatribune.com/2026/04/13/drivers-education-to-become-mandatory-in-all-mississippi-schools/" },
      { name: "WLBT/WDAM, 2024 bill to bring back road test, require driver education course for license", url: "https://www.wlbt.com/2026/04/13/2024-bill-bring-back-road-test-require-driver-education-course-license" },
      { name: "WLOX, July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
      { name: "RHCJC News fact check, Driver's ed law affects all first-time drivers, not just teens", url: "https://rhcjcnews.com/7949/news/drivers-ed-law-affects-all-first-time-drivers-not-just-teens" },
      { name: "Road Ready w Eddie, Mississippi Drivers Education Law 2027 parent guide", url: "https://roadreadydriving.com/ms-drivers-ed-law-2027" },
      { name: "SearchSystems.net, Mississippi license examinations guide (reviewed October 22, 2026)", url: "https://www.searchsystems.net/dmv/mississippi/knowledge-test-and-driving-test" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-11",
    note: "The Wire read the bill as sent to governor, the Legislature's own list of Sen. DeBar's 2024 bills (which shows SB 2695 approved by Gov. Tate Reeves on May 10, 2024), an MDE notice to superintendents, and reporting from the Mississippi Free Press, Magnolia Tribune, WLBT/WDAM, WLOX and the RHCJC fact-check team. Several dates in this story do not line up, and readers should know it. The bill says it takes effect July 1, 2024, and orders a fiscal report by July 1, 2025, but the school mandate starts with the 2026-2027 year and the license requirement starts July 1, 2027. Some outlets, including WLOX and WLBT, describe the course requirement as starting July 1, 2026; the bill text and the Driver Service Bureau put the license requirement at July 1, 2027, with only the hardship license rule starting in 2026. The Wire could not load the Driver Service Bureau's own pages (they refused automated requests), so the road test question rests on the bill text, which does not itself reinstate a road test, and on a third-party guide. The Wire could not find roll call votes, the 2025 fiscal report, or a state-set price for private courses. The Wire did not contact the sponsor, the Department of Public Safety or the Department of Education.",
  },
  {
    slug: "mississippi-bans-cell-cultured-dairy-products",
    bill: "HB 1153",
    title: "Mississippi bans lab-grown milk and tightens fake-meat labels",
    session: "2026 Regular Session",
    becameLaw: "without signature",
    signedOn: "2026-03-23",
    effective: "2026-07-01",
    topics: ["Business and jobs","Health care"],
    oneSentence: "Mississippi now bans making or selling milk grown from animal cells in a lab, and it tightens rules on how fake meat must be labeled.",
    whatItDoes: [
      "The biggest change is a ban. No person may make, sell or offer for sale a cell-cultured dairy product in Mississippi, according to the Keller and Heckman law firm's write-up. That means a product meant to copy or replace milk that is grown from animal cells outside a live animal, including mammary cells grown in a lab dish.",
      "The law also rewrites the state's food-labeling rules. It updates definitions for meat, plant protein, insect protein and cultivated protein, and says a product is not misbranded if a clear qualifying word sits right next to the meat word on the label. The Department of Agriculture and Commerce gets stronger tools: stop-sale orders, embargo power and complaint-based enforcement, according to the bill summary.",
      "It builds on House Bill 1006, the 2025 law that banned cell-cultured meat.",
    ],
    whyItHappened: [
      "Supporters framed it as protecting real dairy in a state where the industry is small and shrinking. Agriculture Commissioner Andy Gipson said the roughly 50 dairy farms left in Mississippi needed the help, according to Protein Production Technology International. The state's own count in June 2026 put dairy production value at $13 million and about 5,500 milk cows.",
      "Gipson tied the bill to a wider worry about fake food. \"We are living in a time where it seems everything is artificial, and you wonder what is real,\" he said at a National Ag Day event at the Capitol. \"We've seen everything from fake grass to fake meat, and now they've come up with lab-grown, or fake, milk.\"",
      "No cell-cultured dairy product is for sale anywhere yet. The federal Food and Drug Administration has not approved one, PPTI reported, and Green Queen reported that no such product has reached a market worldwide.",
    ],
    whatsBehindIt: [
      "Rep. Bill Pigott, a Republican from District 99 who is himself a beef and dairy farmer, wrote the bill, according to Magnolia Tribune. He has pushed alternative-protein labeling bills since 2019, Green Queen reported, and he also sponsored the 2025 meat ban. Gipson, who was running for governor in 2026, championed it publicly.",
      "The votes were lopsided. The House passed the bill 107 to 5 on February 4, 2026, then agreed to Senate changes 113 to 1 on March 12, 2026, according to Capitol Lens. The lone no vote on the second roll call was Rep. Omeria Scott, a Democrat from District 80.",
      "The Wire found no organized opposition campaign in the pages it read. The Wire could not find a Mississippi group or company quoted arguing that the state should not pick winners in the grocery aisle.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note for HB 1153, so it could not find the state's own estimate of what the law costs to enforce. The Agriculture Department's press release does not put a dollar figure on it.",
      "The cost falls on sellers. A food processing plant, retail store or food establishment that misbrands a product or sells cell-cultured dairy faces a civil penalty of up to $500 per day, capped at $10,000, according to Magnolia Tribune. Green Queen reported that a violating business could also have its license suspended or revoked.",
      "For a household, the direct cost is close to zero today, because the banned product is not on shelves. The Wire found no estimate of what the lost choice costs consumers.",
    ],
    whatChangesForYou: [
      "Your grocery cart will look the same for now. Milk, cheese and ice cream from cows are unaffected, and so are plant milks like almond and oat, which are not made from animal cells.",
      "One category is not covered: precision-fermented dairy, which uses yeast to make milk proteins without animal cells. Green Queen reported that those products, some already sold nationally, are not banned by this law.",
      "If you run a store, restaurant or food plant, the labeling rules and the $500-a-day penalty now apply to you. The law took effect July 1, 2026, so the rules are already in force.",
    ],
    jackson: [
      "The Wire found nothing in the pages it read that is specific to Jackson or Hinds County. The bill's public push happened at the State Capitol, where Gipson held the National Ag Day milking event with lawmakers.",
    ],
    watchFor: [
      "A court fight is the obvious next step, but the Wire found no lawsuit filed against Mississippi over this ban as of December 8, 2026. A related case is moving: on March 23, 2026, the Eleventh Circuit refused to block Florida's cultivated-meat ban, holding that a federal poultry inspection law does not preempt it, according to the Brooks Institute's digest.",
      "Watch the Agriculture Department for enforcement rules and the first stop-sale orders. The Wire found no published rules yet.",
      "Watch the 2027 session for the next Pigott bill.",
    ],
    sources: [
      { name: "Mississippi Department of Agriculture and Commerce press release, April 29, 2026", url: "https://agnet.mdac.ms.gov/agManage/uploads/3362.pdf" },
      { name: "Summary of General Legislation, 2026 Regular Session, Senate Legislative Services Office", url: "https://www.legislature.ms.gov/media/1368/26-summary.pdf" },
      { name: "Capitol Lens, House concurrence vote on HB 1153, March 12, 2026", url: "https://capitollens.org/mississippi/votes/2026-house-0660003-hb1153" },
      { name: "Magnolia Tribune via Mississippi Monitor, Mississippi outlaws lab-grown dairy products", url: "https://www.themississippimonitor.com/mississippi-outlaws-lab-grown-dairy-products" },
      { name: "Keller and Heckman, The Daily Intake, Mississippi Enacts Nation's First Ban on Cell-Cultured Dairy Products", url: "https://www.dailyintakeblog.com/2026/04/mississippi-enacts-nations-first-ban-on-cell%E2%80%91cultured-dairy-products" },
      { name: "Protein Production Technology International, Mississippi bans cell-cultured dairy in first-of-its-kind US law", url: "https://proteinproductiontechnology.com/post/mississippi-bans-cell-cultured-dairy-in-first-of-its-kind-us-law" },
      { name: "Green Queen, After Cultivated Meat, Mississippi Becomes First US State to Ban Cell-Cultured Dairy", url: "https://www.greenqueen.com.hk/mississippi-lab-grown-milk-cell-cultured-dairy-cultivated-meat-ban" },
      { name: "Brooks Institute Animal Law Digest, Issue 340", url: "https://thebrooksinstitute.org/animal-law-digest/us/issue-340" },
      { name: "WLOX, Mississippi outlaws cell-cultured dairy, farmers say pressures remain", url: "https://www.wlox.com/video/2026/04/13/mississippi-outlaws-cell-cultured-dairy-farmers-say-pressures-remain?outputType=amp" },
      { name: "The Dairy News, Mississippi Bans Cell-Cultured Dairy Products to Protect Local Industry", url: "https://dairynews.today/global/news/mississippi-bans-cell-cultured-dairy-products-to-protect-local-industry.html" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-08",
    note: "The Wire read the Agriculture Department's April 29, 2026 press release, the Legislature's own 2026 summary of general legislation, the Capitol Lens roll-call pages, and news and law-firm write-ups from Magnolia Tribune, Keller and Heckman, PPTI, Green Queen, WLOX and The Dairy News. Several pages could not be read: BillTrack50 and the Greenwood Commonwealth returned 403 errors, and the Wire did not get the bill text itself or a fiscal note, so it could not confirm the exact statutory language or any state cost estimate. Sources differ slightly on the governor's action date: the Brooks Institute dates enactment to March 23, 2026, while WLOX posted on March 26 that the bill had just passed and become law without a signature. The Wire used March 23. The Wire did not contact Rep. Pigott, Commissioner Gipson or any opponent of the bill, and found no lawsuit challenging the ban.",
  },
  {
    slug: "firearm-safes-added-to-second-amendment-tax-holiday",
    bill: "HB 1793",
    title: "Mississippi adds gun safes to its Second Amendment sales tax holiday",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-06",
    effective: "2026-07-01",
    effectiveNote: "The exemption itself only applies during the holiday weekend, which ran August 28 to August 30, 2026.",
    topics: ["Taxes and budget","Business and jobs"],
    oneSentence: "Mississippi now skips the state sales tax on gun safes bought during the last weekend in August, the same weekend firearms and hunting gear are already tax free.",
    whatItDoes: [
      "Mississippi already holds a Second Amendment Weekend each year. From 12:01 a.m. on the last Friday in August until midnight the following Sunday, the state charges no sales tax on firearms, ammunition and hunting supplies. HB 1793 adds firearm safes to that list.",
      "The bill defines a firearm safe as a locking container or enclosure built to store one or more firearms. Glass-faced cabinets do not count, according to the bill text. The safe must have a padlock, key lock, combination lock or other locking device.",
      "The exemption also covers a safe you order and pay for during the weekend if the seller accepts it for immediate shipment, even if it arrives later. That only applies if you did not cause the shipping delay, the bill says.",
    ],
    whyItHappened: [
      "The holiday itself is not new. Lawmakers created the Second Amendment Weekend years ago to cut taxes on guns, ammunition and hunting gear for three days each August. Gun safes were left off the list.",
      "The NRA's lobbying arm, the Institute for Legislative Action, called HB 1793 the only Second Amendment measure that passed in 2026 and said no gun-restriction bill became law. The Wire could not find a sponsor statement explaining why safes were added.",
      "The Wire's read: a tax break on safes is an easy sell for lawmakers who want to look pro-gun and pro-safety at the same time, because a safe is storage equipment, not a weapon.",
    ],
    whatsBehindIt: [
      "Representative Bounds, a Republican, filed the bill in the House and it went to the Ways and Means Committee, which handles tax bills. Senator Josh Harkins, a Republican who chairs the Senate Finance Committee, carried it in the Senate.",
      "The vote was not unanimous in spirit. Both chambers adopted a conference report on Sunday, March 29, 2026. Senator Angela Turner-Ford, a Democrat, then asked the Senate to reconsider, arguing the weekend should also exempt diapers, Magnolia Tribune reported.",
      "On March 31, Harkins asked the Senate to table that motion, which kills it, and the Senate did. The bill went to Governor Tate Reeves, who signed it April 6, 2026.",
    ],
    whatItCosts: [
      "The Wire could not find a published dollar estimate of what the exemption costs the state. The bill's legislative history lists a fiscal note, but the file the Wire tried to open returned an error, so the amount is unknown here.",
      "For a household, the saving is the state sales tax on the safe. A $1,000 safe would cost about $70 less that weekend if the 7% state rate applies. Cities may add their own local sales tax, and the bill does not address that.",
      "The state collects less, and the money not collected is the cost. The Wire could not find a breakdown of who benefits by income, or how many safes are sold in Mississippi in a normal August.",
    ],
    whatChangesForYou: [
      "If you were thinking about buying a gun safe, the cheapest weekend of the year is now the last weekend in August. In 2026 that was August 28 to August 30.",
      "The break is narrow. It covers safes, not glass display cabinets, and it covers only those three days. Buy the same safe in September and you pay the tax.",
      "The Department of Revenue posted the 2026 holiday dates and an official guide on its website, dor.ms.gov. The Wire did not find a phone number or deadline for questions in the pages it read.",
    ],
    watchFor: [
      "The next holiday falls on the last Friday in August 2027. The Department of Revenue will publish dates and a guide, as it did on July 10, 2026 for the 2026 weekend.",
      "The 2027 session starts in January. The NRA said it will return to Jackson, and lawmakers who wanted diapers exempted may try again.",
      "The Wire found no lawsuit challenging the exemption. Watch whether the Department of Revenue issues written guidance on what counts as a firearm safe, since the bill excludes glass-faced containers.",
    ],
    sources: [
      { name: "Mississippi Legislature, HB 1793 as sent to governor (full text)", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1700-1799/HB1793SG.htm" },
      { name: "Mississippi Legislature, HB 1793 bill history and vote links", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/HB/HB1793.xml" },
      { name: "Mississippi Department of Revenue, 2026 Legislation summary", url: "https://www.dor.ms.gov/forms-resources/laws-regulations/2026-legislation" },
      { name: "Mississippi Department of Revenue, Second Amendment Sales Tax Holiday: August 28 - August 30", url: "https://www.dor.ms.gov/news/second-amendment-sales-tax-holiday-august-28-august-30" },
      { name: "NRA-ILA, Mississippi: Legislature Adjourns 2026 Session", url: "https://www.nraila.org/articles/20260422/mississippi-legislature-adjourns-2026-session" },
      { name: "Wolters Kluwer VitalLaw, Mississippi: Firearm Safes Included in Tax Free Weekend", url: "https://www.vitallaw.com/news/mississippi-sales-and-use-tax-firearm-safes-included-in-tax-free-weekend/std01e428f5fa6f5c44d58d5eefc98aefa412" },
      { name: "Bloomberg Tax, Mississippi DOR Announces 2026 Second Amendment Sales Tax Holiday", url: "https://news.bloombergtax.com/daily-tax-report-state/mississippi-dor-announces-2026-second-amendment-sales-tax-holiday" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-12-04",
    note: "The Wire read the enrolled bill text and the Legislature's own bill history page, which show the sponsor (Representative Bounds), the committee stops, the March 29 conference report adoptions, the March 30 motion to reconsider, the March 31 tabling, and the April 6, 2026 signature. The Department of Revenue's 2026 legislation page and its holiday announcement confirm the dates. The Wire could not open the fiscal note PDF, so no dollar cost appears here; it also could not read the Magnolia Tribune story directly, because every syndication copy it tried returned an access error, and relied on search excerpts of that story for the Turner-Ford diaper argument and the Harkins motion to table. The Wire did not open the individual vote tally PDFs, so it does not report vote counts. The Wire did not contact Representative Bounds, Senator Turner-Ford, the Department of Revenue or the NRA. The 7% figure is the general Mississippi state sales tax rate; the Wire did not find a source in this run stating the rate for safes specifically, and local taxes may apply on top.",
  },
  {
    slug: "sexual-battery-mandatory-minimum-sentences",
    bill: "HB 525",
    title: "Mississippi sets minimum prison terms for sexual battery",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Public safety","Courts and families"],
    oneSentence: "Mississippi now requires at least five years in prison for a first sexual battery of a child under 16, and at least ten years for a second.",
    whatItDoes: [
      "The biggest change is a floor under the sentence. Before July 1, 2026, a judge could sentence someone convicted of sexual battery of a child under 16 to as little as no prison time at all, because the old law set only a maximum of 30 years. The new law says the judge must impose at least five years and no more than 30 for a first offense.",
      "For a second or later offense, the range is now 10 to 40 years. A mandatory minimum means the judge has no choice about the bottom of the range: the person must serve at least that long.",
      "The law also lets a judge issue a criminal sexual assault protection order barring the offender from any contact with the victim, regardless of their relationship. The order must stay in place at least two years after any prison term and supervision end. Violating it is a misdemeanor, a crime punishable by up to a year in jail, here carrying a fine of up to $500 or up to six months in the county jail.",
    ],
    whyItHappened: [
      "The bill's own title says its purpose: to create a mandatory minimum for the crime of sexual battery. Under the old version of Section 97-3-101, the sexual battery of a child under 16 carried a maximum of 30 years and no minimum, so two people convicted of the same crime could receive very different sentences.",
      "The Wire could not find a sponsor statement, hearing record, or news report explaining what specific case or event prompted HB 525. The bill was filed on January 12, 2026 and referred to the House Judiciary B committee.",
    ],
    whatsBehindIt: [
      "The bill was authored by Republican Rep. Remak and co-sponsored by Reps. Hulum, Hall, Harris, Hurst, Owen and McLean, according to the bill's header. It passed the House 114 to 1 on February 11, 2026, with Rep. Karriem the only no vote, according to the official vote sheet.",
      "The Senate changed the bill and passed it 44 to 7 on March 10, 2026. The House refused to accept the Senate version, and a conference committee, a small group of lawmakers from each chamber appointed to settle differences, rewrote the bill. The House adopted that report 112 to 0 and the Senate 35 to 2.",
      "The Wire could not find any group that publicly lobbied for or against HB 525, and no lawmaker explained a no vote in the records the Wire read. The Mississippi Independent and WLBT both listed the bill among the year's new laws without describing opposition.",
    ],
    whatItCosts: [
      "The Wire could not find a published fiscal note for HB 525. A fiscal note is the Legislature's own estimate of what a bill will cost. The bill history page links to one, but the file returned an error when the Wire tried to open it, so the Wire cannot say what the state expects to spend.",
      "Longer minimum sentences mean more people held in state prisons for more years, and Mississippi pays for prison beds out of the general fund. The Wire found no figure for that cost in the documents it read.",
      "For a household, the law carries no fee or tax. The only money it names is the $500 fine a judge may impose for violating a criminal sexual assault protection order.",
    ],
    whatChangesForYou: [
      "If someone in your family is charged with sexual battery of a child under 16, the outcome now has a floor. A plea deal or a judge's sympathy cannot produce a sentence below five years for a first offense.",
      "A victim can ask the court for a criminal sexual assault protection order at sentencing, and it lasts at least two years past the end of the sentence and any probation or parole. The clerk must enter it in the Mississippi Protection Order Registry within 24 hours, weekends and holidays included.",
      "The law applies to crimes committed on or after July 1, 2026. Cases from before that date are sentenced under the old rules.",
    ],
    watchFor: [
      "The Wire's read: the death penalty for child sexual battery that many news reports attached to this bill is not in HB 525. It is in Senate Bill 2821, a separate law the governor approved April 8, 2026, that creates the crime of capital sexual battery and takes effect the same day. Watch for court challenges to that law, since the U.S. Supreme Court barred the death penalty for child rape in Kennedy v. Louisiana in 2008.",
      "Watch the Mississippi Department of Corrections population reports for whether the new minimums add prisoners, and the next session for any bill to fund the added beds.",
      "Watch whether prosecutors in Hinds County and elsewhere seek the new protection orders, and whether the registry keeps up with the 24 hour filing requirement.",
    ],
    sources: [
      { name: "Mississippi Legislature, HB 525 as sent to governor", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/HB/0500-0599/HB0525SG.pdf" },
      { name: "Mississippi Legislature, HB 525 bill history", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/HB/HB0525.xml" },
      { name: "Mississippi Legislature, HB 525 conference report", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/cr/HB0525CR.pdf" },
      { name: "Mississippi House vote sheet, HB 525 February 11, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0370035.pdf" },
      { name: "Mississippi Senate vote sheet, HB 525 March 10, 2026", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0640041.pdf" },
      { name: "Mississippi House vote sheet, HB 525 conference report", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/house/0850004.pdf" },
      { name: "Mississippi Senate vote sheet, HB 525 conference report", url: "https://billstatus.ls.state.ms.us/2026/pdf/votes/senate/0860017.pdf" },
      { name: "Mississippi Legislature, SB 2821 as sent to governor", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/SB/2800-2899/SB2821SG.pdf" },
      { name: "The Mississippi Independent, These new state laws take effect on July 1", url: "https://msindy.org/p/new-state-laws-taking-effect" },
      { name: "WLOX, JULY 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
      { name: "WLBT, New laws in Mississippi take effect on July 1", url: "https://www.wlbt.com/2026/07/01/new-laws-mississippi-take-effect-july-1-heres-what-you-need-know" },
      { name: "WLBT, Mississippi expands death penalty to include child sexual battery", url: "https://www.wlbt.com/2026/08/13/mississippi-expands-death-penalty-include-child-sexual-battery" },
      { name: "Death Penalty Information Center, Mississippi enacts new capital sexual battery law", url: "https://deathpenaltyinfo.org/at-suggestion-of-the-trump-administration-mississippi-enacts-new-capital-sexual-battery-law-openly-defying-u-s-supreme-court-precedent" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-11-21",
    note: "The Wire read the enrolled text of HB 525, its bill history, the conference report, all four vote sheets, and the enrolled text of SB 2821, plus four news reports. The editor's note attached the death penalty provision to HB 525, but the documents do not support that: HB 525 amends Section 97-3-101 only to add minimums and protection orders, while SB 2821 creates capital sexual battery and the death penalty procedure. The Mississippi Independent's July 1 roundup also folds the two together, and the Wire flagged the discrepancy in the watchFor section rather than repeating it. The fiscal note link on the bill history page returned a 404 error, so the Wire could not report a cost estimate. The Wire could not find any advocacy group's position on HB 525 or any lawmaker's explanation of a no vote, and it did not contact the sponsor, the conferees, or the governor's office.",
  },
  {
    slug: "lottery-money-roads-schools-made-permanent",
    bill: "HB 325",
    title: "Lottery money for roads and schools is now permanent, with no 2028 cutoff",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-02-16",
    effective: "2026-07-01",
    topics: ["Taxes and budget","Transportation","Schools"],
    oneSentence: "Mississippi made permanent the split that sends the first $80 million of lottery money each year to roads and everything above that to schools.",
    whatItDoes: [
      "The biggest change is that the lottery split no longer has an end date. Under the old law, the arrangement was set to expire June 30, 2028, according to Mississippi First. HB 325 deletes that cutoff, so the same two-way split keeps running.",
      "The rule itself stays the same. All net lottery proceeds go into the State Highway Fund, and any money above $80 million in a fiscal year goes to the Education Enhancement Fund, according to the bill text. That fund pays for early childhood learning collaboratives, the Classroom Supply Fund and other education purposes.",
      "The bill also makes permanent a second pot of money for roads. Fees the Department of Revenue collects from sports betting go to the State Highway Fund for highway and bridge repair, and the bill removes the date on which that arrangement would have ended, according to the Legislature's summary.",
    ],
    whyItHappened: [
      "Lawmakers created the lottery in a 2018 special session and promised the first $80 million a year to roads and bridges for a limited time. The Clarion Ledger reported at the time that the first 10 years of up to $80 million a year would go to state roads and bridges or to match federal infrastructure money, with anything above that going to public education.",
      "That deadline created a planning problem. Transportation Director Brad White told WLBT in April 2026 that knowing the $80 million is coming lets the agency plan. He said MDOT has paved more than 3,100 miles of two-lane roads with lottery money since 2018.",
      "Without the change, the first $80 million would have gone back to the state's general fund, the pot of money lawmakers spend on almost everything, according to WLBT.",
    ],
    whatsBehindIt: [
      "Rep. Steve Massengill, a Republican from District 13, sponsored the bill, and it was referred to the House Transportation Committee. It passed the House 121 to 0 on January 14, 2026, with one member absent, and the Senate 52 to 0 on February 4, 2026, according to the roll calls recorded from the Legislature's journals.",
      "The vote was unanimous in both chambers, and every Democrat who voted joined every Republican. The Wire found no organized opposition in the pages it read.",
      "The two sides had different reasons to like it. Road builders and MDOT got a guaranteed stream they can plan around, and schools kept the money above the cap. Mississippi First, an education policy group, counted it among the session's wins for early childhood programs.",
    ],
    whatItCosts: [
      "The bill carries no new appropriation, meaning it does not itself spend a dollar. It decides where money already collected goes. The Wire could not find a fiscal note for HB 325 in the pages it read.",
      "The size of the stakes is visible in the transfers. The lottery has sent $858,125,962.15 to the state since it started in November 2019, according to the Mississippi Lottery Corporation. In fiscal year 2025, the Education Enhancement Fund received $103,800,242.17 from the lottery, WLBT reported.",
      "The money comes from people who buy tickets, not from a tax line on a paycheck. The tradeoff is between two public purposes: every dollar above $80 million that goes to schools is a dollar not going to the general fund, and every dollar under the cap is a dollar not going to schools.",
    ],
    whatChangesForYou: [
      "Most households will not see a bill or a check change. What changes is what the state can count on. A parent whose child attends a state-funded pre-K collaborative, or a teacher who uses the classroom supply card, is downstream of the Education Enhancement Fund that this bill keeps filling.",
      "Drivers get the more visible benefit. MDOT's lottery program pays for paving two-lane roads, and White told WLBT the agency has paved more than 3,100 miles of them since 2018.",
      "The Wire found no deadline, hearing or filing step for residents in the pages it read. The public record to watch is the lottery's monthly transfer announcements, which show how much went to roads and how much went to schools.",
    ],
    watchFor: [
      "The next test is the money itself. The lottery reported $39,743,762.04 in transfers for fiscal year 2027 through October 2026, which is the running total before the $80 million road cap is reached. Once transfers pass $80 million, the rest starts flowing to schools.",
      "The 2027 session, which Mississippi First says it is preparing for, is the next chance for lawmakers to revisit the split. Because the expiration date is gone, changing it now takes a new bill rather than letting it lapse.",
      "The Wire found no lawsuit challenging HB 325 in the pages it read.",
    ],
    sources: [
      { name: "HB 325 as sent to the Governor (Mississippi Legislature)", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/HB/0300-0399/HB0325SG.pdf" },
      { name: "Summary of General Legislation 2026 Regular Session, Senate Legislative Services Office", url: "https://www.legislature.ms.gov/media/1368/26-summary.pdf" },
      { name: "Mississippi Department of Revenue, 2026 Legislation", url: "https://www.dor.ms.gov/forms-resources/laws-regulations/2026-legislation" },
      { name: "LegiList, Mississippi HB 325 (actions and roll calls)", url: "https://legilist.com/states/mississippi/bill/2026/hb-325" },
      { name: "Mississippi First, As New Education Laws Take Effect, A Look Back at the 2026 Legislative Session", url: "https://www.mississippifirst.org/2026-legislative-session-review/" },
      { name: "WLBT, MDOT executive director discusses latest funding totals from lawmakers", url: "https://www.wlbt.com/2026/04/20/mdot-executive-director-discusses-latest-funding-totals-lawmakers?outputType=amp" },
      { name: "WLBT, Education Enhancement Fund receives $9.7 million from MS Lottery proceeds", url: "https://www.wlbt.com/2025/06/09/education-enhancement-fund-receives-97-million-ms-lottery-proceeds" },
      { name: "Mississippi Lottery Corporation, Mississippi Lottery Approaches Seventh Anniversary with $858 Million in State Transfers", url: "https://www.mslottery.com/mississippi-lottery-approaches-seventh-anniversary-with-858-million-in-state-transfers" },
      { name: "Mississippi Lottery Corporation, Lottery Sends More Than $9.7 Million to State", url: "https://www.mslottery.com/lottery-sends-more-than-9-7-million-to-state" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-11-19",
    note: "The Wire read the signed bill text, the Legislature's own end-of-session summary, the Department of Revenue's 2026 legislation list, the roll call record, Mississippi First's session review, two WLBT stories and two Mississippi Lottery press releases. The bill is broader than a schools-only story: it also makes permanent the sports betting fee money that goes to the State Highway Fund, and the Wire led with the lottery split because that is the larger and better documented piece. The Wire could not open policyrisk.com, which returned an error, and did not use it. The Wire could not find a fiscal note for HB 325, a list of registered lobbyists for or against it, or any statement from the governor explaining his approval; the signing date of February 16, 2026 comes from the Legislature's summary and the roll call record, which agree. The Wire did not contact the sponsor, MDOT, the Department of Education or the governor's office. The Wire found nothing in the pages it read that is specific to Jackson or Hinds County, so that section is empty.",
  },
  {
    slug: "medicaid-appropriation-fiscal-2027-budget",
    bill: "HB 1912",
    title: "Mississippi gives Medicaid a $1.17 billion share of a $7.36 billion budget",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-06",
    effective: "2026-07-01",
    effectiveNote: "The money covers the state fiscal year that runs July 1, 2026 through June 30, 2027.",
    topics: ["Health care","Taxes and budget"],
    oneSentence: "Mississippi will spend $1.17 billion of its own money on Medicaid next year, a 16% jump that squeezed the rest of a $7.36 billion state budget.",
    whatItDoes: [
      "House Bill 1912 pays for the Division of Medicaid, the state-federal health insurance program for poor children, pregnant women, the elderly and people with disabilities, for the year that starts July 1, 2026. The bill sends $1,026,866,812 from the state's General Fund, the main pot of money the state collects from taxes and spends as it chooses.",
      "The Legislative Budget Office counts $1,170,096,815 in total state support for Medicaid, because that figure adds other state funds to the General Fund share. That is the $1.17 billion number. The whole program, including federal money, comes to about $8.5 billion, Magnolia Tribune reported.",
      "The bill also directs $100 million from the Capital Expense Fund, a separate savings account the state uses for building and one-time projects, to Medicaid operations.",
    ],
    whyItHappened: [
      "The Division of Medicaid asked for a $390 million increase in state money. It told lawmakers it had burned through its cash reserves and warned that even a small state shortfall could snowball, because every state dollar draws federal matching money that is lost if the state cannot pay its share.",
      "The federal pandemic relief dollars that propped up the program for years are gone. Mississippi Public Broadcasting reported that lawmakers had held Medicaid funding steady while that COVID-19 money absorbed the cost increases, and that cushion no longer exists.",
      "Enrollment is not the driver. The agency's January report to the Legislative Budget Office showed 644,869 people on the rolls, down 11,917 from the year before, Magnolia Tribune reported.",
    ],
    whatsBehindIt: [
      "The bill's lead sponsor was Rep. Clay Deweese, a Republican, with Rep. John Read and seven other House members. Senate Appropriations Chairman Briggs Hopson, a Republican from Vicksburg, said the Medicaid number left little room for anything else.",
      "\"It did come down some, but it didn't come down to the point where we felt there was enough room to be able to fund much more than Medicaid and education increases,\" Hopson said, according to MPB.",
      "The vote was lopsided. The House adopted the conference report 115 to 2 and the Senate adopted it unanimously, according to Magnolia Tribune. On the floor, Rep. Omeria Scott, a Democrat, argued that lawmakers knew Medicaid would rise before they offered teacher pay proposals, and said more money will be needed next year.",
    ],
    whatItCosts: [
      "The state's General Fund budget for fiscal 2027 is $7,372,845,882, which is $230,490,090, or 3.23%, more than the year before, according to the Legislative Budget Office. Medicaid's General Fund line rose $120,227,038, or 13.26%, in that schedule; the larger $165 million figure counts all state support.",
      "The state expects to collect $7,532,400,000 in General Fund revenue and sets aside 2%, or $150,648,000, as a reserve. That leaves $7,386,463,988 to spend, and the budget leaves an unencumbered balance of $13,618,106 on June 30, 2027. In plain terms, the state plans to spend almost every dollar it takes in.",
      "The Wire found no figure in the documents it read showing what this budget costs an individual household. The money comes from state taxes, mostly sales tax ($2,921,600,000, or 38.31% of the estimate) and individual income tax ($2,117,800,000, or 27.77%).",
    ],
    whatChangesForYou: [
      "If you are on Medicaid, the bill keeps the program running at current eligibility. It does not expand who qualifies. The performance targets in the bill assume 668,825 enrolled recipients and 55,000 children in the Children's Health Insurance Program.",
      "The bill keeps a temporary ride program, up to $2,750,000, for kidney dialysis patients 65 or older or disabled whose income is at or below 135% of the federal poverty level. It also funds home and community based waiver slots, such as 20,121 funded slots for elderly and disabled people.",
      "If you work for a public school, the squeeze showed up in your paycheck. Negotiators settled on a $2,000 raise for teachers and another $2,000 for special education teachers, far below the $5,000 and $6,000 proposals. House Education Chairman Rob Roberson noted the Highway Patrol got no raise at all.",
    ],
    jackson: [
      "The budget includes $3,770,690 in state Health Department money for legal expenses tied to the City of Jackson water litigation, according to the Legislative Budget Office summary.",
    ],
    watchFor: [
      "The fiscal year starts July 1, 2026. Medicaid must send monthly financial reports to the Legislative Budget Office and the PEER Committee, and those reports are the first public signal of whether $1.17 billion is enough.",
      "Rep. Scott said on the floor that more money will be needed next year. The Legislative Budget Office's November 2026 estimate, reported by Mississippi Today, puts an additional $266 million available for the 2027 session.",
      "Gov. Tate Reeves line-item vetoed HB 1924 and SB 3071, cutting $1.65 million in Gulf Coast Restoration funds and $1.55 million in opioid settlement funds from the final budget, the Legislative Budget Office reported.",
    ],
    sources: [
      { name: "Legislative Budget Office, Budget Bulletin Fiscal Year 2027", url: "https://www.lbo.ms.gov/pdfs/fy27_bulletin.pdf" },
      { name: "Legislative Budget Office, Budget Summary 2026 Legislative Session", url: "https://www.lbo.ms.gov/pdfs/2026_leg_sesn_sum.pdf" },
      { name: "Mississippi Legislature bill status, HB 1912 history", url: "https://billstatus.ls.state.ms.us/2026/pdf/history/HB/HB1912.xml" },
      { name: "Mississippi Legislature, HB 1912 as sent to governor", url: "https://billstatus.ls.state.ms.us/documents/2026/html/HB/1900-1999/HB1912SG.htm" },
      { name: "Magnolia Tribune, State funding for Mississippi Medicaid tops $1 billion", url: "https://magnoliatribune.com/2026/03/30/state-funding-for-mississippi-medicaid-tops-1-billion" },
      { name: "Mississippi Public Broadcasting, Pay raise for Mississippi teachers lands below early proposals as Medicaid pressures budget", url: "https://www.mpbonline.org/blogs/news/pay-raise-for-mississippi-teachers-lands-below-early-proposals-as-medicaid-pressures-budget" },
      { name: "Mississippi Today via DeSoto County News, What lived and died in the 2026 Mississippi legislative session", url: "https://desotocountynews.com/mississippi-news/what-lived-and-died-in-the-2026-mississippi-legislative-session/" },
      { name: "The Mississippi Independent, Gov. Reeves makes ample use of vetoes during 2026 session", url: "https://msindy.org/p/gov-reeves-makes-ample-use-of-vetoes" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-11-14",
    note: "The Wire read the Legislative Budget Office's two budget documents, the bill status history and enrolled text of HB 1912, and reports from Magnolia Tribune, Mississippi Public Broadcasting, Mississippi Today and The Mississippi Independent. Mississippi does not pass one budget bill. It passes a package of agency appropriations bills, and HB 1912 is the Medicaid piece. The $7.36 billion figure is the General Fund total across that package, and the $1.17 billion is the Legislative Budget Office's \"state support\" total for Medicaid, which is larger than the $1,026,866,812 General Fund line in the bill itself. Readers should not treat those two numbers as the same measure. The Wire could not find a published per-household cost for this budget, and did not contact the sponsor, the Division of Medicaid or the governor's office. The Wire also could not confirm from the documents it read whether any lawsuit has been filed over this appropriation.",
  },
  {
    slug: "winter-storm-fern-zero-interest-loans-cities-counties",
    bill: "SB 2632",
    title: "Mississippi lends cities and counties storm money, interest-free until FEMA pays",
    officialTitle: "Local Governments Disaster Recovery Emergency Loan Program Act",
    session: "2026 Regular Session",
    becameLaw: "signed",
    effective: "2026-04-28",
    effectiveNote: "The Wire could not find the signing date or the effective date of the version that became law; April 28, 2026 is the date MEMA opened the application window.",
    topics: ["Local government","Taxes and budget"],
    oneSentence: "Mississippi now lends cities and counties money to clean up after Winter Storm Fern, charging no interest until FEMA pays, then 3% a year on anything left over.",
    whatItDoes: [
      "The state runs a loan program for local governments hit by Winter Storm Fern, the ice and snow storm that crossed Mississippi January 23 to 27, 2026. The Mississippi Emergency Management Agency runs it, according to MEMA's program page. A city, county, utility district or school district borrows money to pay for storm work it has already done, then repays the state when FEMA reimburses it.",
      "The first version, Senate Bill 2632, set a 1% monthly rate, which works out to 12% a year. Governor Tate Reeves vetoed it March 23, 2026, and the Legislature then reworked the plan. The version now in effect charges no interest up front and 3% a year only on whatever FEMA does not cover, according to MEMA and SuperTalk Mississippi.",
      "Borrowers must name a dedicated source of money to repay the loan if FEMA says no. The vetoed bill let a city pledge its sales tax distribution or its homestead exemption reimbursement. MEMA's page says any remaining balance must be paid off within two years of FEMA's final decision.",
    ],
    whyItHappened: [
      "Winter Storm Fern hit more than half the state, with north Mississippi and the Delta hit hardest, SuperTalk reported. It is widely considered Mississippi's worst winter weather since 1994. Oxford lost trees, power lines and roads to ice.",
      "Cities and counties were paying for debris removal and repairs while waiting on FEMA, which can take months to send money. The loan program is meant to be bridge financing so local budgets do not have to carry the cost alone, according to MEMA.",
      "MEMA's disaster page says Public Assistance, the FEMA program that reimburses governments for emergency response, debris removal and repairs, was approved for 82 Mississippi counties.",
    ],
    whatsBehindIt: [
      "Senator Scott Delano sponsored the bill, and Representative Clay Deweese and Senator Hob Bryan handled it on the floor, according to the governor's veto message. MEMA staff and the governor's staff helped write it.",
      "The fight was over one word. The conference report both chambers adopted unanimously on March 12, 2026 said \"one percent (1%) monthly.\" Reeves said his staff negotiated that 1% monthly rate, about 12% a year, and that the enrolled bill he received had already lost the word \"monthly\" before either chamber voted to remove it. He called the change \"plainly unconstitutional\" and \"possibly criminal.\"",
      "Lieutenant Governor Delbert Hosemann and Senator Tyler McCaughn said the word was a clerical error and that the Senate fixed it openly. Hosemann called the veto message \"inaccurate\" and \"malicious.\" The Wire could not find a record of a veto override vote; the Senate's own session summary lists zero Senate vetoes overridden in 2026.",
    ],
    whatItCosts: [
      "The Mississippi Association of Supervisors says the loan pool is $125 million. The Wire could not find a fiscal note or Legislative Budget Office estimate for the program, and the MEMA page does not state the appropriation behind the pool.",
      "For a city, the cost is the interest. A town that borrows $1 million and gets fully reimbursed pays nothing extra. If FEMA denies the whole claim, 3% a year on $1 million is about $30,000 a year, and the balance must be cleared within two years of FEMA's final decision.",
      "Loans cannot exceed 75% of a borrower's eligible expenses, and money is split among applicants in proportion to documented damage rather than first come, first served. The Wire could not find how much of the $125 million has been lent.",
    ],
    whatChangesForYou: [
      "If you live in one of the 39 counties MEMA lists, including Hinds, your city or county may be doing storm repairs with state money instead of waiting on FEMA or borrowing from a bank at market rates. That can mean work starts sooner.",
      "You do not apply. Only governments and public entities apply, and they must already have a FEMA project at Phase 4 in FEMA's Grants Portal and a submitted Request for Public Assistance.",
      "The application window opened April 28, 2026 and closes April 30, 2027, and no loan may be issued after July 1, 2027. MEMA takes questions at 601-933-6379 or DisasterRecoveryLoan@mema.ms.gov. If FEMA denies a claim, watch your city or county budget: the repayment has to come from somewhere, and the loan agreement requires a pledged source.",
    ],
    jackson: [
      "Hinds County is on MEMA's list of counties covered by the loan program. The Wire could not find whether Hinds County or the City of Jackson has applied or been awarded a loan.",
    ],
    watchFor: [
      "The application deadline of April 30, 2027, and the July 1, 2027 cutoff for issuing any loan. MEMA must report to the Legislature by October 1 and February 1 each year on the program, according to the session summary.",
      "FEMA's reimbursement decisions. Every dollar FEMA rejects becomes a local bill at 3%, and the two-year clock starts at FEMA's final determination.",
      "Whether anyone investigates the enrolled-bill change Reeves described. He asked the Senate President to look into it, and the Wire could not find that any inquiry has been opened or closed.",
    ],
    sources: [
      { name: "Governor's veto message for Senate Bill 2632, March 23, 2026", url: "https://billstatus.ls.state.ms.us/documents/2026/pdf/veto/SB2632.pdf" },
      { name: "Summary of General Legislation 2026 Regular Session, Senate Legislative Services Office", url: "https://www.legislature.ms.gov/media/1368/26-summary.pdf" },
      { name: "MEMA, 2026 Local Government Disaster Recovery Emergency Loan Program Winter Storm Fern", url: "https://www.msema.org/about/about-mema/recovery/public-assistance/2026-local-government-disaster-recovery-emergency-loan" },
      { name: "Mississippi Association of Supervisors, MEMA 2026 loan program notice", url: "https://www.mssupervisors.org/mema-2026-local-government-disaster-recovery-emergency-loan-program-winter-storm-fern" },
      { name: "SuperTalk Mississippi, Reeves' veto of disaster loan bill sparks dispute with Mississippi lawmakers, March 24, 2026", url: "https://www.supertalk.fm/reeves-veto-of-disaster-loan-bill-sparks-dispute-with-mississippi-lawmakers" },
      { name: "SuperTalk Mississippi, Bill-by-bill recap of the 2026 Mississippi legislative session, April 6, 2026", url: "https://www.supertalk.fm/bill-by-bill-recap-of-the-2026-mississippi-legislative-session/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-11-13",
    note: "The Wire read the governor's full veto message for SB 2632, the Senate's 2026 session summary, MEMA's program page and FAQ, the Mississippi Association of Supervisors notice and two SuperTalk reports. The bill number is the weak spot. SB 2632 is the vetoed version, and the Wire could not find the number of the reworked bill that created the program now running. The session summary's entry for the loan program was truncated in the copy the Wire could read, and billstatus, LegiScan and similar trackers refused automated readers. The Wire also could not find a fiscal note, the signing date, the effective date, or any override vote; the Senate summary reports zero Senate vetoes overridden in 2026, which suggests lawmakers passed a new bill rather than overriding. The Wire did not contact Senator Delano, Representative Deweese, MEMA or the governor's office. The $125 million pool figure comes from the supervisors association, not from MEMA's page. The 39-county list is MEMA's.",
  },
  {
    slug: "voter-citizenship-checks-shield-act",
    bill: "SB 2588",
    title: "New law requires citizenship checks of Mississippi voters against a federal database",
    officialTitle: "SHIELD Act",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-01",
    effective: "2026-07-01",
    effectiveNote: "A federal court order issued before the law took effect limits the federal database it relies on.",
    topics: ["Elections"],
    oneSentence: "When you register, and once a year after that, the state checks your name against a federal immigration database and can make you prove you are a citizen.",
    whatItDoes: [
      "When you apply to register, the registrar checks your information against driver's license records. If those records say you are not a citizen, or you gave no license number and the state cannot find one, you count as a possible noncitizen. The registrar must then run you through a federal immigration database, according to the bill summary the Wire read. That database is SAVE, kept by the Department of Homeland Security, according to Ballotpedia.",
      "If both checks say you are not a citizen, the registrar mails you a notice. You have 30 days to send proof: a birth certificate, a U.S. passport or naturalization papers, the documents an immigrant receives on becoming a citizen. If you do not, your registration sits in 'pending' status. You can still vote by affidavit ballot, a ballot set aside until your registration is sorted out, but it counts only if you bring proof within five days.",
      "The secretary of state must also run the whole voter roll through SAVE once a year, at least 180 days before a federal election. Local election commissioners send flagged voters the same notice. A SAVE match alone cannot remove anyone, and no one can be removed because of a SAVE match in the 90 days before a federal election.",
    ],
    whyItHappened: [
      "Supporters say the law helps ensure only eligible citizens register to vote, the Mississippi Independent reported. The sponsor, Sen. Jeremy England, a Republican, told MPB he does not believe noncitizen voting is widespread but argued the law is needed to bolster public confidence in election integrity. England told the Senate that purging a noncitizen from the rolls would give people 'more confidence in our elections, I believe,' Magnolia Tribune reported.",
      "The Wire's read: the numbers behind it are small. England told the Senate that about 1.7 million Mississippians were registered in the last election and about 15 noncitizens were found on the rolls, Magnolia Tribune reported. Sen. Johnny DuPree, a Democrat, asked why so much attention was going to 15 people, some of whom may have checked a box by mistake.",
    ],
    whatsBehindIt: [
      "The bill passed the House 80 to 41 on March 4, with 77 Republicans, two Democrats and one independent in favor, and the Senate 31 to 16 on party lines, according to Ballotpedia. Gov. Tate Reeves signed it April 1 and called it 'another win for election integrity.'",
      "Civil rights groups argued the checks could disenfranchise eligible voters, MPB reported: naturalized citizens, people who changed a name after marriage, and people with discrepancies in government records. The Mississippi Independent added students who register to vote while attending college in Mississippi. Lydia Grizzell of the ACLU of Mississippi urged Mississippians to keep their records current and watch the mail for notices, MPB reported.",
    ],
    whatItCosts: [
      "The Wire could not find a published cost estimate for the checks. The Wire's read: SAVE is a federal system, so the state's cost is staff time in county registrar offices and the secretary of state's office, plus the mailed notices.",
      "For a flagged voter, the cost is paperwork: finding a birth certificate, passport or naturalization papers and getting them to the registrar within 30 days.",
    ],
    whatChangesForYou: [
      "England told MPB that voters would only be affected if the state flags them as a potential noncitizen, which triggers the documentation process. If you get a letter, you have 30 days to send a birth certificate, a passport or naturalization papers.",
      "If you are a naturalized citizen or you changed your name, check your registration before the Nov. 3 election, the date SuperTalk gave for the midterms. Jade Craig, an assistant professor at the University of Mississippi School of Law, told MPB to confirm your status and mailing address with the county registrar well before Election Day.",
    ],
    jackson: [
      "In Hinds County, as everywhere else, the registrar sends the notice when you register, and local election commissioners send it after the yearly roll check, according to the bill summary. The Wire could not find how many Hinds County voters, if any, have been flagged.",
    ],
    watchFor: [
      "A federal judge, Sparkle L. Sooknanan, ruled before the law took effect that the expanded SAVE system is unlawful in its current form and cannot be used for voter checks while the case continues, the Associated Press reported. England told MPB the ruling does not necessarily stop the state, because the law refers to the existing SAVE database or any successor system. MPB reported an appeal was expected; the Wire found no later reporting.",
      "The yearly roll check must come at least 180 days before a federal general election. The Wire's read: for the Nov. 3 election, that date passed in May, before the law took effect, so the first required sweep may not come until 2028. The Wire could not find a statement from Secretary of State Michael Watson on when the first sweep will run.",
    ],
    sources: [
      { name: "SB 2588 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2588-2026" },
      { name: "Ballotpedia: Mississippi legislators enact citizenship checks for voter list maintenance, seven other election-related bills (April 20, 2026)", url: "https://news.ballotpedia.org/2026/04/20/mississippi-legislators-enact-citizenship-checks-for-voter-list-maintenance-seven-other-election-related-bills/" },
      { name: "Magnolia Tribune: New Mississippi laws aimed at curbing illegal immigration could face challenges from ACLU (via the Star-Herald)", url: "https://www.starherald.net/new-mississippi-laws-aimed-curbing-illegal-immigration-could-face-challenges-aclu-69e03b22eb06b" },
      { name: "MPB: Federal judge blocks Mississippi plan to verify voter citizenship before 2026 elections", url: "https://www.mpbonline.org/blogs/news/federal-judge-blocks-mississippi-plan-to-verify-voter-citizenship-before-2026-elections/" },
      { name: "Mississippi Free Press (AP): States can't use SAVE to check voter citizenship, judge rules", url: "https://www.mississippifreepress.org/states-cant-use-save-to-check-voter-citizenship-judge-rules/" },
      { name: "The Mississippi Independent: These new state laws take effect on July 1", url: "https://msindy.org/p/new-state-laws-taking-effect" },
      { name: "SuperTalk: In-person absentee voting will look different in Mississippi ahead of midterms", url: "https://www.supertalk.fm/in-person-absentee-voting-will-look-different-in-mississippi-ahead-of-midterms/" },
      { name: "WLOX: July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The Wire read the bill's section-by-section summary and history on PolicyRisk, a commercial bill tracker, because the Legislature's own site and LegiScan refuse automated readers. Vote counts and the signing date are from Ballotpedia and the tracker. Quotes are from Magnolia Tribune's report as published by the Star-Herald. The court ruling is described from the Associated Press as published by the Mississippi Free Press and from MPB; neither copy the Wire read carries a date. MPB spells the ACLU's policy manager's name Grizell and the Tribune spells it Grizzell; the Wire used the Tribune's spelling. The Wire did not contact Sen. England, the secretary of state's office or the ACLU before publication.",
  },
  {
    slug: "teens-with-guns-tried-as-adults",
    bill: "SB 2710",
    title: "Teens who carry a gun during a violent crime now go straight to adult court",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Public safety", "Courts and families"],
    oneSentence: "A teenager who has a gun during a violent crime is charged as an adult, and adults who put stolen guns in kids' hands face long prison terms.",
    whatItDoes: [
      "Before this law, a child's case went to circuit court, the adult court, automatically only under a narrower rule limited to crimes punishable by life or death, WLBT reported; otherwise a youth court judge had to transfer it, MPB reported. Now circuit court takes the case from the start in three situations, according to the bill summary the Wire read. They are an act punishable by life or death, an act involving a deadly weapon, and a crime of violence committed while the child has a firearm. The summary says children under 13 cannot be prosecuted, though their parents can be sued.",
      "It creates a new felony, a serious crime, for shooting into a group of two or more people. The base penalty is 5 to 15 years in prison. At a place of worship, courthouse, school, playground or park it is 5 to 20 years, and 5 to 30 if anyone in the group is under 18. For a gang member it is 10 to 30.",
      "Stolen guns get their own ladder. Knowingly keeping or selling one is 5 years for a first conviction, and a second conviction, or a case with two or more stolen guns, counts as trafficking at 15 years or more. Selling or giving one to a child is 10 to 20 years, rising to 10 to 30 if the gun is later used in a violent crime and 10 to 40 if it is used in a murder. Schools must also tell the youth court when they expel a student and why.",
    ],
    whyItHappened: [
      "Attorney General Lynn Fitch asked lawmakers for the bill and called it a way to help reduce the strain on the state's troubled youth court system, MPB reported. Supporters, including Fitch, said it answers rising youth gun violence and repeat gun offenses, the Mississippi Independent reported.",
      "Ken Winter, executive director of the Mississippi Association of Chiefs of Police, called it 'a good law,' MPB reported. 'It's only going to affect people who are involved in violent crimes, and it's going to affect people who are passing firearms down to juveniles,' he said.",
    ],
    whatsBehindIt: [
      "Sen. Joey Fillingane, a Republican, sponsored it. The House and Senate passed different versions. A conference committee, a small group from both chambers that works out one version, settled them March 31, and Gov. Tate Reeves signed the bill April 8, according to the bill history.",
      "The bill faced opposition from Democrats worried about minors' rights, MPB reported, and some pointed out that the gun only has to be present, not used. The chairman of the Legislative Black Caucus said adults have to be able to explain to kids that 'decisions have life-changing consequences.' Keisha Coleman of the Office of Neighborhood Safety and Engagement told MPB that prevention should be funded at the same level as enforcement.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note, the Legislature's own estimate of what a bill will cost. The Wire's read: the costs fall on county jails and the Department of Corrections, which hold adults, and on circuit courts and district attorneys, which now take cases youth courts used to handle. Longer sentences for stolen-gun crimes mean more prison years to pay for. The Wire found no published estimate.",
      "The Wire's read: for a family, the cost is the difference between the two systems. Youth court is 'uniquely designed to address behavioral challenges and provide resources to that child and to that family,' Hinds County Youth Court Judge Carlyn Hicks told WLBT, and those resources are not available in the adult system, she said.",
    ],
    whatChangesForYou: [
      "If your teenager has a gun during a crime of violence, the case starts in adult court. Judge Hicks gave WLBT the example of a teen caught burglarizing a home who comes into possession of a firearm. 'But sometimes just being there is enough. And that's scary,' she said.",
      "If you sell or hand off a gun, make sure it is not stolen. Knowingly transferring a stolen gun to anyone is now a felony, and to a child it is 10 to 20 years.",
    ],
    jackson: [
      "Hinds County Youth Court will lose a slice of its cases to the circuit court. Judge Hicks urged parents to 'know where your children are' and who their friends are, telling WLBT that the resources youth court offers a family 'are no longer available... in the adult system.'",
    ],
    watchFor: [
      "How the Hinds County district attorney's office uses its new power to file directly in circuit court, and whether the strain on youth court eases, as the attorney general said it would.",
      "Whether the rule that a gun need only be present, not used, draws a court challenge. The Wire did not search court dockets for one.",
    ],
    sources: [
      { name: "SB 2710 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2710-2026" },
      { name: "MPB: Mississippi to try armed minors in violent crimes as adults under new law", url: "https://www.mpbonline.org/blogs/news/mississippi-to-try-armed-minors-in-violent-crimes-as-adults-under-new-law/" },
      { name: "WLBT: Mississippi law expands when juveniles can be tried as adults (July 3, 2026)", url: "https://www.wlbt.com/2026/07/03/mississippi-law-expands-when-juveniles-can-be-tried-adults/" },
      { name: "The Mississippi Independent: These new state laws take effect on July 1", url: "https://msindy.org/p/new-state-laws-taking-effect" },
      { name: "WLOX: July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The penalty ranges and the under-13 rule are from the bill summary on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. Reports differ on the age floor: MPB says the law applies to minors 13 and older, WLOX wrote 18 and under, and the Mississippi Independent reported children as young as 10 could be transferred. The Wire followed the tracker, which matches MPB, and will correct this entry if the bill text shows otherwise. The Wire left the Legislative Black Caucus chairman unnamed because it could not check the spelling of his name in MPB's report against the Legislature's roster, which refuses automated readers. Quotes are from MPB and WLBT. The Wire did not contact the attorney general's office or Sen. Fillingane before publication.",
  },
  {
    slug: "joint-custody-is-now-the-starting-point-in-divorce",
    bill: "HB 1662",
    title: "Divorcing parents now start at a 50-50 custody split",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Courts and families"],
    oneSentence: "In new custody cases, judges begin by presuming both parents get equal time and an equal say, and a parent who wants more must prove why.",
    whatItDoes: [
      "The law 'shifts the starting point for judges,' as the Mississippi Independent put it. In cases where the first temporary or first final custody order is entered after July 1, 2026, the court presumes that joint custody and equal parenting time are best for the child, according to the bill summary the Wire read.",
      "A parent can overcome that presumption with a preponderance of the evidence, meaning more likely than not. The law gives reasons such as a parent's absence, mental illness, substance abuse, sex offender status, prison or other serious facts. If the judge departs from 50-50, the order must explain why. If both parents agree on joint custody, the court presumes that is best.",
      "Where parents share time equally, child support is figured for each parent and the higher earner pays the difference. Courts presume it harms a child to give any custody to a parent with a history of family violence, and a parent who makes a completely unfounded violence claim pays the other side's court costs and lawyer fees.",
    ],
    whyItHappened: [
      "Supporters say the change encourages both parents to remain actively involved in their children's lives, the Mississippi Independent reported. The Independent called it one of the most significant changes to Mississippi custody law in decades.",
    ],
    whatsBehindIt: [
      "The House and Senate passed different versions. A conference committee, a small group from both chambers that works out one version, wrote a compromise that both chambers adopted on March 31 and April 1. Gov. Tate Reeves signed it April 8, according to the bill history. The Wire could not find the final vote counts in the reporting it reviewed.",
      "Critics question whether a default 50-50 framework adequately accounts for complicated family situations and whether it could create unintended consequences in difficult custody disputes, the Independent reported. The Wire's read: the family violence rules and the written-findings requirement answer part of that.",
    ],
    whatItCosts: [
      "The Wire's read: the state pays little, because the change is in what judges presume, not in any program. For parents, the money moves through child support. Under the equal-time formula the parent who earns more pays the difference between the two guideline amounts. So, by the Wire's read, a higher earner who used to pay full guideline support may pay less, and a lower earner may receive less than before, depending on each family's income.",
      "The Wire found no published estimate of the effect on lawyer fees.",
    ],
    whatChangesForYou: [
      "If your first custody order comes after July 1, 2026, expect the judge to start at equal time. If you want primary custody, gather evidence on grounds such as the ones the law names. If you already have a custody order, the equal-time presumption does not apply to later changes to that order, according to the summary.",
      "Schools and doctors must give both parents access to a child's records. A parent cannot be refused because they are not the 'custodial' parent.",
    ],
    watchFor: [
      "The Wire's read: the Mississippi Supreme Court and Court of Appeals will decide what counts as enough evidence to overcome the presumption, and the first appeals from orders entered after July 1 are the ones to watch.",
      "The Wire will update this entry when the enrolled bill text and the final vote counts can be read.",
    ],
    sources: [
      { name: "HB 1662 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB1662-2026" },
      { name: "The Mississippi Independent: These new state laws take effect on July 1", url: "https://msindy.org/p/new-state-laws-taking-effect" },
      { name: "Magnolia Tribune: From teacher pay to illegal immigration: New laws set to take effect in Mississippi", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "WLBT (via WTVA): New laws in Mississippi take effect on July 1", url: "https://www.wtva.com/2026/07/01/new-laws-mississippi-take-effect-july-1-heres-what-you-need-know/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The section-by-section description comes from PolicyRisk, a commercial bill tracker, checked against the Mississippi Independent, Magnolia Tribune and WLBT; the Wire did not read the enrolled bill, because the Legislature's site and LegiScan refuse automated readers. The Wire did not contact any lawmaker, family lawyer or advocacy group before publication.",
  },
  {
    slug: "hospitals-can-spend-more-before-asking-the-state",
    bill: "HB 3",
    title: "Hospitals can now spend twice as much before asking the state's permission",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-02-04",
    effective: "2026-02-04",
    effectiveNote: "Took effect the day it was signed.",
    topics: ["Health care", "Business and jobs"],
    oneSentence: "Hospitals and other providers can spend twice as much on improvements before needing a state permit, and UMMC's own exemption is limited to the Jackson area.",
    whatItDoes: [
      "Mississippi makes hospitals, nursing homes and clinics get a certificate of need before building, adding services or buying big equipment. A certificate of need is a state permit that says the project is needed; the Department of Health grants or denies it, and competitors can object. The law doubles the spending thresholds that trigger the permit: for clinical improvements other than major medical equipment, from $5 million to $10 million, Mississippi Today reported. Major medical equipment now needs a permit above $3 million, according to the bill summary the Wire read.",
      "It narrows the University of Mississippi Medical Center's exemption. UMMC did not need a permit for facilities or equipment used for education; now that exemption is limited to the area around UMMC's main campus and the Jackson Medical Mall, Mississippi Today reported. If UMMC seeks to make a capital improvement or open a new facility outside the Jackson area, the Department of Health must determine that the expense fulfills a 'substantial and meaningful academic function,' SuperTalk reported from the bill text. The HB 1622 summary the Wire read puts that finding inside a defined area of Jackson instead, and lets existing facilities keep the exemption as long as they are not moved; the Wire could not settle the difference.",
      "The Department of Health must also study whether small hospitals should be exempt for dialysis units and geriatric psychiatric units.",
    ],
    whyItHappened: [
      "A similar bill reached Gov. Tate Reeves in 2025 and he vetoed it over a provision tied to a legal dispute between Texas-based Oceans Healthcare and St. Dominic Hospital, SuperTalk reported. This year's bill removed the provision that led to the veto, Mississippi Today reported.",
      "A federal court ruled in January 2026 that the state's decades-long moratorium was unconstitutional, the law firm Bradley wrote in its session recap; a moratorium is a freeze on permits for new health care facilities. The reforms came on the heels of that ruling, Bradley wrote.",
    ],
    whatsBehindIt: [
      "Rep. Sam Creekmore, the New Albany Republican who chairs the House Public Health and Human Services Committee, wrote the bill, and it passed both chambers unanimously, SuperTalk reported. State Health Officer Dr. Dan Edney told SuperTalk that having to get a permit to spend money over a threshold is, 'in my opinion, ridiculous.' The Board of Health and the health department had recommended eliminating the thresholds, he said, but 'they chose to double them, which is a good move.'",
      "The UMMC limit is about competition: the bill seeks to level the playing field between UMMC and other health care providers, Mississippi Today reported. Critics of certificate-of-need laws argue they stifle competition and fail to lower costs; advocates say they ensure communities have access to a range of services, not only the profitable ones, Mississippi Today reported. With more than half of Mississippi's rural hospitals at risk of closing, some argue the laws keep struggling hospitals from opening profitable services, the report said.",
    ],
    whatItCosts: [
      "The Wire could not find a state cost estimate, a fee schedule or an estimate of what hospitals will save. The Wire's read: a project that falls between the old threshold and the new one no longer goes through the state's review, and the time that saves is the point of the law.",
      "Whether patients pay less is the open question. Stakeholders are divided on whether the permit law lowers costs, Mississippi Today reported.",
    ],
    whatChangesForYou: [
      "The Wire's read: hospitals may renovate, add imaging and expand units faster, because fewer projects go through the permit process and the objections that come with it.",
      "If you use UMMC's clinics outside the Jackson area, a new one will need the Department of Health to find that it serves a meaningful academic function, SuperTalk reported.",
    ],
    jackson: [
      "The law draws a line around UMMC's home turf: the area around its main campus and the Jackson Medical Mall, Mississippi Today reported. The HB 1622 summary says UMMC can also plan and build clinical research units in Jackson without a permit.",
    ],
    watchFor: [
      "The Department of Health's feasibility study on exempting small hospitals' dialysis and geriatric psychiatric units. The Wire could not find a due date in its sources.",
      "HB 1622, signed March 23, 2026, goes further for rural hospitals: a Small Community Hospital Pilot that lets hospitals in counties with no town over 15,000 people add services without a permit, with an application deadline of June 30, 2027. The Wire will explain it separately.",
    ],
    sources: [
      { name: "HB 3 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB3-2026" },
      { name: "SuperTalk: Bill reforming Mississippi's CON laws heads to governor's desk with unanimous support", url: "https://www.supertalk.fm/bill-reforming-mississippis-con-laws-heads-to-governors-desk-with-unanimous-support/" },
      { name: "Mississippi Today: Governor signs bill for hospital improvements as lawmakers work to boost rural facilities (read via OurTupelo)", url: "https://ourtupelo.com/governor-signs-bill-for-hospital-improvements-as-lawmakers-work-to-boost-rural-facilities/" },
      { name: "Bradley: Mississippi 2026 Legislative Session Recap", url: "https://www.bradley.com/insights/publications/2026/05/mississippi-2026-legislative-session-recap" },
      { name: "HB 1622 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB1622-2026" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The Wire read SuperTalk's report, Bradley's recap and the bill summaries on PolicyRisk, a commercial bill tracker. Mississippi Today's report was read through its syndication copy on OurTupelo, which carries no byline or date in the copy the Wire read. The Legislature's site and LegiScan refuse automated readers, so the Wire did not read the enrolled bill. SuperTalk and the HB 1622 summary describe the UMMC academic-function finding differently, and the Wire could not settle which is right. The Wire did not contact UMMC, the Department of Health or Rep. Creekmore before publication.",
  },
  {
    slug: "casinos-take-child-support-out-of-big-wins",
    bill: "SB 2369",
    title: "Win $2,000 at a casino while owing child support, and the state takes what you owe",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-03-19",
    effective: "2026-07-01",
    effectiveNote: "The Gaming Commission and the Department of Human Services have until Jan. 1, 2027 to build the system.",
    topics: ["Courts and families", "Business and jobs"],
    oneSentence: "Casinos must check big winners against a state list of parents behind on child support and send the money they owe to the state before paying them.",
    whatItDoes: [
      "The Department of Human Services, or MDHS, will send casinos a daily list of parents who owe back child support. The check applies to a win of $2,000 or more at a slot machine or a sportsbook, Bradley and SuperTalk reported; WLOX put it at more than $2,000. The bill summary the Wire read says the rule covers winnings that require a federal tax form. If the winner is on the list, the casino withholds what is owed, sends it to MDHS within seven days and pays out whatever is left; card and table games such as poker and craps are exempt, SuperTalk reported.",
      "MDHS holds the money for 30 days. The parent can ask for a hearing in that window, but only about a mistaken identity or a wrong amount, not about the support order itself. Casinos may keep a fee of up to $35 per payment, starting with the second payment for annuities, slot jackpots paid in installments, and cannot be sued for following the list, according to the bill summary.",
    ],
    whyItHappened: [
      "About 170,000 of Mississippi's roughly 200,000 child support cases have an arrearage, meaning someone is behind, according to MDHS figures reported by WLOX. Federal data show Mississippi collected 53% of court-ordered child support in 2024, against a 65% national rate, DeSoto County News reported. Senate Gaming Chairman David Blount, a Jackson Democrat, cited state data showing 153,964 children are owed $1.7 billion in past-due support.",
      "MDHS had pushed for the policy for four years, spokesperson Mark Jones said, according to DeSoto County News. Louisiana's version intercepted an average of nearly $1 million a year in its first nine years, the National Child Support Engagement Association reported, according to the same story.",
    ],
    whatsBehindIt: [
      "Similar bills had failed in past sessions, SuperTalk reported. This time Sen. Walter Michel, a Ridgeland Republican, wrote the bill; the House passed it 92 to 22 in early March and Gov. Tate Reeves signed it March 19, according to DeSoto County News and the bill history. The Wire could not find who cast the 22 no votes or why.",
      "Michel said the bill aims mainly at slot payouts reported to the IRS, chiefly wins over $2,000, and explicitly covers slot annuities and sports bets, DeSoto County News reported. MDHS thanked the Gaming Commission, the attorney general and the gaming industry for collaborating on the bill, Jones said.",
    ],
    whatItCosts: [
      "The Wire could not find an official estimate of how much the state expects to collect; Louisiana's program averaged nearly $1 million a year, the National Child Support Engagement Association reported. The bill summary allows casinos a fee of up to $35 per payment, and the Wire could not tell from the summary whether the fee comes out of the winner's money or the state's. Someone who owes more than the jackpot gets nothing.",
      "The Wire's read: the state's cost is building the daily list and the hearing process at MDHS, both due by Jan. 1, 2027.",
    ],
    whatChangesForYou: [
      "If you owe back child support and hit a $2,000 jackpot, the casino must withhold what you owe and send it to the state. If you are owed support, the money arrives after a 30-day hold unless the other parent asks for a hearing.",
      "The Wire's read: everyday play is not affected, because the rules cover only wins large enough for a tax form, and casinos do not have to re-check the same person for 24 hours.",
    ],
    watchFor: [
      "Jan. 1, 2027: the deadline for the Gaming Commission and MDHS to have the list, the fees and the hearing process in place. The Wire's read: until then the law is on the books but the system to run it may not be fully running.",
      "The first annual numbers from MDHS on how much was intercepted.",
    ],
    sources: [
      { name: "SB 2369 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2369-2026" },
      { name: "WLOX: July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
      { name: "DeSoto County News: Mississippi Legislature OKs law to seize gambling jackpots from parents behind on child support", url: "https://desotocountynews.com/mississippi-news/mississippi-legislature-oks-law-to-seize-gambling-jackpots-from-parents-behind-on-child-support/" },
      { name: "SuperTalk: Bill-by-bill recap of the 2026 Mississippi legislative session", url: "https://www.supertalk.fm/bill-by-bill-recap-of-the-2026-mississippi-legislative-session/" },
      { name: "Bradley: Mississippi 2026 Legislative Session Recap", url: "https://www.bradley.com/insights/publications/2026/05/mississippi-2026-legislative-session-recap" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The hold, hearing and fee details are from the bill summary on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. The caseload figure is from WLOX; the vote, the collection rates and the MDHS and Louisiana figures are from DeSoto County News, whose story carries no byline in the copy the Wire read. Sources differ on whether the threshold is $2,000 or more than $2,000. The Wire did not contact Sen. Michel, MDHS or the Gaming Commission before publication.",
  },
  {
    slug: "insurers-must-cover-cancer-biomarker-tests",
    bill: "HB 565",
    title: "Health plans must now pay for biomarker tests that guide cancer and Alzheimer's care",
    officialTitle: "Jill's Law",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-03-16",
    effective: "2026-07-01",
    effectiveNote: "Applies to each plan as it starts or renews on or after July 1, 2026.",
    topics: ["Health care"],
    oneSentence: "State-regulated health plans, Medicaid and the state employee plan must cover biomarker testing for cancer, Alzheimer's and other diseases when solid medical evidence supports it.",
    whatItDoes: [
      "A biomarker is a measurable sign in your blood, tissue or genes that shows a disease is there or which treatment is likely to work; biomarker testing matches a tumor to a drug before it is prescribed. The law requires health plans regulated by the Mississippi Insurance Department and Medicaid to cover the tests for diagnosis, treatment, management or monitoring, according to the bill summary the Wire read. The Mississippi Independent reported it also covers the State and School Employees' Health Insurance Plan. Coverage is required when the evidence supports the test, such as FDA labeling, Medicare coverage decisions or national clinical guidelines, according to the summary.",
      "Plans must post their biomarker policies online. If a plan denies a test that meets the law's evidence standards, it must give a detailed written reason, and plans must post an easy way to request exceptions or appeal. Prior authorization, a plan's advance approval of a test, must be decided within state time limits, and coverage has to be arranged to avoid repeat biopsies. Medicaid had 60 days from July 1 to add the billing codes.",
    ],
    whyItHappened: [
      "The bill is named for Jill Eure, who died at 48 in 2025 after a battle with multiple myeloma; her husband, Rep. Casey Eure, represents part of Harrison County, WLOX reported.",
      "Mississippi's cancer death rate is 23% higher than the national average, according to Centers for Disease Control and Prevention figures cited by the law firm Bradley. With this law Mississippi became the 23rd state to require the coverage, SuperTalk reported.",
    ],
    whatsBehindIt: [
      "The bill moved without a fight the Wire could find: it passed the House, passed the Senate unanimously on March 4, and Gov. Tate Reeves signed it March 16, according to WLOX and the bill history. Supporters said the change removes obstacles to an accurate diagnosis. 'Biomarker testing can help doctors detect Alzheimer's earlier and make a more accurate diagnosis,' Blair Ewing of the Alzheimer's Association Mississippi Chapter told WLOX.",
      "The Wire's read: the usual objection to coverage mandates is their cost to insurers and employers, and the Wire found no organized opposition in the reporting it reviewed. Self-insured plans, where a large employer pays claims itself instead of buying insurance, follow federal law rather than state mandates. Workers in those plans may not see the change; that is general insurance law, not something the Wire found in Mississippi reporting on this bill.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note, the Legislature's own estimate of what a bill will cost. The Wire's read: for Medicaid and the state employee plan, the state pays for more tests, and for private plans the cost spreads across premiums. The Wire found no Mississippi estimate of the net cost either way.",
      "For a patient, the change is a covered claim instead of an out-of-pocket bill or a skipped test.",
    ],
    whatChangesForYou: [
      "If you or a family member is diagnosed with cancer after your plan renews on or after July 1, 2026, ask the oncologist about biomarker testing and expect the plan to cover it when guidelines support it. If a plan says no to a test that meets the evidence standard, it must tell you why in writing, and its appeal route must be posted.",
      "The Wire's read: a fully insured plan, one where an insurance company pays the claims, through a Mississippi employer, Medicaid or the state employee plan is covered, and a large employer's self-insured plan may not be.",
    ],
    watchFor: [
      "Plans had to post their policies within 60 days of enactment and must post changes 30 days ahead. The Insurance Department can audit compliance; watch for its first enforcement actions.",
      "The Wire's read: denials and appeals in the first renewal cycle will show whether the evidence standard is read broadly or narrowly.",
    ],
    sources: [
      { name: "HB 565 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB565-2026" },
      { name: "WLOX: July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
      { name: "WLOX: Mississippi Senate passes 'Jill's Law,' requiring insurance coverage for biomarker testing (March 5, 2026)", url: "https://www.wlox.com/2026/03/05/mississippi-senate-passes-jills-law-requiring-insurance-coverage-biomarker-testing/" },
      { name: "The Mississippi Independent: These new state laws take effect on July 1", url: "https://msindy.org/p/new-state-laws-taking-effect" },
      { name: "SuperTalk: Bill-by-bill recap of the 2026 Mississippi legislative session", url: "https://www.supertalk.fm/bill-by-bill-recap-of-the-2026-mississippi-legislative-session/" },
      { name: "Bradley: Mississippi 2026 Legislative Session Recap", url: "https://www.bradley.com/insights/publications/2026/05/mississippi-2026-legislative-session-recap" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "Coverage rules, deadlines and the signing date are from the bill summary and history on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. The tracker's page lists no sponsor, and the Wire could not confirm who sponsored the bill. Background on Jill Eure and the bill's purpose is from WLOX. The Wire did not contact Rep. Eure, the Insurance Department or any insurer before publication.",
  },
  {
    slug: "new-state-hires-can-retire-after-30-years-again",
    bill: "HB 4073",
    title: "New state workers can retire after 30 years again, and retirees can come back sooner",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Business and jobs", "Taxes and budget"],
    oneSentence: "The law softens last year's pension cuts for new hires, lets retirees return to state jobs after 30 days at 80% pay, and creates a state-run retirement account.",
    whatItDoes: [
      "PERS, the Public Employees' Retirement System, is the pension plan for state employees such as teachers and first responders, WDAM reported. In 2025 the Legislature created Tier 5 for anyone hired after March 1, 2026, requiring 35 years of service for full benefits and making the plan a hybrid defined contribution plan instead of a defined benefit plan, Mississippi Today reported. A defined benefit plan promises a set monthly check; a defined contribution plan builds an account. This law cuts the service requirement back to 30 years and bases benefits on an employee's highest four years of pay instead of eight, Mississippi Today reported.",
      "Retirees can return to a state job after a 30-day break instead of 90, earning up to 80% of the job's salary with no new benefits and no annual raises, through July 1, 2036. Elected officials, school superintendents and college administrators are excluded, according to the bill summary the Wire read. Retired teachers get their own path: back after 30 days, for up to five years, paid at up to 125% of the state salary schedule, with no more than half going to the teacher and the rest to PERS.",
      "It also creates Mississippi Work and Save, a voluntary retirement account run by the state treasurer. Employers may offer it and enroll workers automatically, workers can opt out, and the self-employed can join; money comes out of paychecks into a Roth IRA, a retirement account funded with after-tax dollars. Contributions start by Aug. 1, 2028, and fees are capped at 0.75% a year after a three-year start-up period, according to the summary.",
    ],
    whyItHappened: [
      "PERS has about $26 billion in unfunded liabilities, the gap between what it has promised retirees and what it holds, Mississippi Today reported. Last year's cuts were meant to stop the gap from growing, but opponents said they would make hiring and keeping state employees such as teachers and first responders harder, Mississippi Today reported. First responders asked for 25 years and got 30, WDAM reported.",
      "Sen. Joey Fillingane, a Republican, pointed to the teacher shortage, WDAM reported. 'If they're still willing to sit out for 30 days and come back making 80% of what they were formerly making and still be of service in their field, then we think that's a huge win,' he said.",
    ],
    whatsBehindIt: [
      "Rep. Jody Steverson, a Republican, sponsored the bill. The House and Senate adopted a conference committee's compromise on March 29, nearly unanimously, Mississippi Today reported; a conference committee is a small group from both chambers that works out one version of a bill. Gov. Tate Reeves signed it April 8.",
      "The Wire's read: what did not pass matters as much. The Senate's plan to put $1 billion into PERS over a decade died, as did the House's idea to tie a $600 million transfer to legalizing mobile sports betting, Mississippi Today reported. The Wire's read: the $26 billion gap is unchanged, and the Wire found no new money toward it in this law.",
    ],
    whatItCosts: [
      "The Wire could not find the pension system's cost estimate for the Tier 5 changes, and found no new money toward the $26 billion gap in the reporting it read. The Wire's read: shorter careers and a four-year pay average mean higher benefits per retiree than last year's plan, which the system must fund.",
      "For a new teacher or officer hired after March 1, 2026, the change is worth five years of working life. For a retiree who comes back, 80% of a $50,000 job is $40,000 on top of a pension.",
    ],
    whatChangesForYou: [
      "Hired into a PERS job after March 1, 2026: you are in Tier 5, and you can now retire with full benefits after 30 years.",
      "Already retired: you can take a state job 30 days after you leave, at up to 80% of its pay, and keep your pension. If your employer offers Work and Save, or you are self-employed: watch for sign-ups by 2028.",
    ],
    watchFor: [
      "The PERS board can set a later date than 30 days for returns; watch its rules. Work and Save must be running by Aug. 1, 2028.",
      "Sen. Joey Fillingane said leaders are still discussing a plan moving forward, WDAM reported; the Wire found no date.",
    ],
    sources: [
      { name: "HB 4073 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB4073-2026" },
      { name: "Mississippi Today: What lived and died in the 2026 Mississippi legislative session (via DeSoto County News)", url: "https://desotocountynews.com/mississippi-news/what-lived-and-died-in-the-2026-mississippi-legislative-session/" },
      { name: "WDAM (via WLBT): Mississippi lawmakers reach compromise on changes to PERS Tier 5 plan", url: "https://www.wlbt.com/2026/03/31/mississippi-lawmakers-reach-compromise-changes-pers-tier-5-plan/" },
      { name: "Magnolia Tribune: From teacher pay to illegal immigration: New laws set to take effect in Mississippi", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "Bradley: Mississippi 2026 Legislative Session Recap", url: "https://www.bradley.com/insights/publications/2026/05/mississippi-2026-legislative-session-recap" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The return-to-work rules, the Work and Save program and the signing date are from the bill summary and history on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. That tracker's summary describes the Tier 5 pay average as the highest eight years; Mississippi Today, Bradley and Magnolia Tribune all report the law changed it to four, and the Wire went with the news reports. The Wire did not contact PERS, Rep. Steverson or Sen. Fillingane before publication.",
  },
  {
    slug: "teachers-get-a-2000-raise-and-a-new-attendance-law",
    bill: "SB 2103",
    title: "Teachers get a $2,000 raise, and schools get a new attendance law",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    topics: ["Schools", "Taxes and budget"],
    oneSentence: "Every public school teacher's minimum salary rises by $2,000 this school year, special education teachers get $4,000, and the same law rewrites the rules on absences.",
    whatItDoes: [
      "The minimum salary schedule is the floor the state pays teachers by license and years of experience. It rises for the 2026-27 school year, and the raise is $2,000 for teachers and assistant teachers, Mississippi First reported. Special education teachers get an extra $2,000 supplement, for $4,000; school psychologists and occupational therapists get $2,000 and school resource officers $5,000, WLOX reported, and career-tech instructors get $2,000, Magnolia Tribune reported. The money is in a separate bill, HB 1935, the Department of Education's budget, which Gov. Tate Reeves also signed April 8.",
      "The law also raises the base amount the state sends districts per student to $7,201.77 from $6,845, Magnolia Tribune reported, and sets assistant teachers' minimum pay at $19,000.",
      "Attendance rules change too. A student counts as present for the day at 66% of the school day, according to the bill summary; Magnolia Tribune reported the figure as 60%. Missing 10% of school days makes a child chronically absent, schools must contact families after three absences, and eight unlawful absences build a legal case against the parent. Students at school-sanctioned activities are not counted absent.",
    ],
    whyItHappened: [
      "Mississippi's average teacher salary will be $55,704 after the raise, still last in the country, according to National Education Association figures reported by WLOX. The House wanted $5,000; the Senate offered $2,000, then $6,000 spread over three years; the chambers landed on $2,000, Mississippi Today reported.",
      "After the haggling over school choice subsided, lawmakers in both chambers shifted their focus to a teacher pay raise, Mississippi Today reported.",
    ],
    whatsBehindIt: [
      "Sen. Angela Burks Hill, a Republican, sponsored the policy bill, and Rep. Karl Oliver, a Republican, is listed as the sponsor of the budget bill. Both went to conference committees, small groups from both chambers that settle one version of a bill. HB 1935's compromise was adopted March 29 and 30, SB 2103's on April 1, and both bills were signed April 8, according to the bill histories.",
      "The Mississippi Association of Educators said the raise is appreciated and every bit helps, but is somewhat canceled out by rising insurance costs and the cost of living, WMC reported.",
    ],
    whatItCosts: [
      "The Wire could not find the Legislature's cost figure for the raise. The education budget bill sets $2.81 billion for the student funding formula for the year that began July 1, 2026, according to the bill summary the Wire read. The Wire could not tell from the summary how much of that is the raise. For a teacher, $2,000 a year is about $167 a month before taxes.",
    ],
    whatChangesForYou: [
      "Teachers and the listed staff see the raise in paychecks for the 2026-27 school year. Parents see new absence rules: after three absences the school must contact you, five excused absences per semester is the limit without the superintendent's approval, and after the third illness absence the school needs a doctor's note.",
      "Retired teachers who came back under the old return-to-work law lose that option after July 2, 2026; the new path runs through the PERS law, HB 4073. PERS is the state retirement system.",
    ],
    watchFor: [
      "Nov. 1, 2026: the deadline for districts' written policies on excuse documents and family outreach; the state's model policy was due Aug. 15. Districts must publish chronic absenteeism data every year; watch for the first reports.",
      "The 2027 session. The House's $5,000 bill, HB 1126, died this year, Mississippi First reported, and the Wire found no statement about next year's plans.",
    ],
    sources: [
      { name: "SB 2103 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2103-2026" },
      { name: "HB 1935 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB1935-2026" },
      { name: "HB 4073 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB4073-2026" },
      { name: "Mississippi First: As New Education Laws Take Effect, A Look Back at the 2026 Legislative Session", url: "https://www.mississippifirst.org/2026-legislative-session-review/" },
      { name: "WLOX: July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
      { name: "WLBT (via WTVA): New laws in Mississippi take effect on July 1", url: "https://www.wtva.com/2026/07/01/new-laws-mississippi-take-effect-july-1-heres-what-you-need-know/" },
      { name: "Magnolia Tribune: From teacher pay to illegal immigration: New laws set to take effect in Mississippi", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
      { name: "Mississippi Today: What lived and died in the 2026 Mississippi legislative session (via DeSoto County News)", url: "https://desotocountynews.com/mississippi-news/what-lived-and-died-in-the-2026-mississippi-legislative-session/" },
      { name: "WMC (via WLOX): New law gives Mississippi teachers a pay raise", url: "https://www.wlox.com/2026/07/02/new-law-gives-mississippi-teachers-pay-raise/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The salary schedule, attendance rules and signing dates are from the bill summaries and histories on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. The tracker's HB 1935 page lists Karl Oliver in its header and William Tracy Arnold below it, and the Wire could not confirm which is the sponsor. The tracker says a student counts present at 66% of the day; Magnolia Tribune reported 60%. The Wire did not contact Sen. Hill, Rep. Oliver, the Department of Education or the Mississippi Association of Educators before publication.",
  },
  {
    slug: "absentee-ballots-go-straight-into-the-machine",
    bill: "HB 859",
    title: "Vote absentee in person, and your ballot now goes straight into the counting machine",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-03-19",
    effective: "2026-07-01",
    topics: ["Elections"],
    oneSentence: "In-person absentee voters now feed their ballot into a scanner instead of sealing it in an envelope, so it is counted at 7 p.m. on election night.",
    whatItDoes: [
      "Before this law, an in-person absentee voter filled out a ballot at the circuit clerk's office, sealed it in an envelope, and the envelope sat until after the polls closed on election night. Now the clerk prints your ballot, you mark it and you feed it into the same kind of scanner used at the polls, according to the bill summary the Wire read. You still show voter ID and sign the voter's certificate.",
      "In-person absentee voting starts up to 45 days before an election and ends at noon the Saturday before a Tuesday election. A signature mismatch is not a reason to reject an in-person absentee ballot. Clerks must seal the scanners every night, keep a seal log and print a daily count that anyone can request.",
      "Mailed absentee ballots still arrive in envelopes, stay locked at the registrar's office and are counted when the polls close. Ballots that scanners reject go to a trained resolution board of at least three people, which can make a duplicate the scanner will read. Every county must record each absentee application and ballot in the Statewide Election Management System.",
    ],
    whyItHappened: [
      "'We got rid of the envelope this year,' Sen. Jeremy England, a Vancleave Republican, told SuperTalk. 'At 7 p.m. on Election Day, those votes are going to be tallied just like everybody else's.' Under the old system, absentee ballots were not counted until after the polls closed, which often led to long waits for results, particularly in rural areas, SuperTalk reported.",
      "Supporters said feeding the ballot into a machine reduces the risk of a ballot being disqualified, WLOX reported. England told SuperTalk the bill stemmed from growing distrust of elections, and SuperTalk cited a University of California San Diego survey in which 40% of respondents nationwide doubted votes would be counted accurately in 2026.",
    ],
    whatsBehindIt: [
      "Rep. Noah Sanford, a Republican, sponsored the bill. It passed with a single dissenting vote, SuperTalk reported, and Gov. Tate Reeves signed it March 19, according to the bill history. It was one of eight election bills enacted in 2026, Ballotpedia reported.",
      "A companion law, HB 858, bars any ballot scanner that can make a wireless connection from being used in an election, Ballotpedia reported.",
    ],
    whatItCosts: [
      "Counties and cities may buy or rent scanners that meet state standards, and county supervisors pay for the seals, according to the bill summary. The Wire could not find a statewide cost estimate or a figure for Hinds County.",
    ],
    whatChangesForYou: [
      "If you vote absentee in person for the Nov. 3 election, the window runs Sept. 21 through noon on Saturday, Oct. 31, SuperTalk reported. Bring your ID, fill out the application, sign the certificate, mark the printed ballot and feed it into the scanner yourself.",
      "Once you cast an absentee ballot, by mail or in person, it is final; you cannot also vote at your precinct.",
    ],
    jackson: [
      "For most Jackson voters the change applies at the Hinds County circuit clerk's office. The Wire could not find how many in-person absentee ballots Hinds County expects.",
    ],
    watchFor: [
      "Election night, Nov. 3: whether Hinds County and the state report results faster than in past years.",
      "The daily in-person absentee counts that clerks must now print.",
    ],
    sources: [
      { name: "HB 859 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB859-2026" },
      { name: "SuperTalk: In-person absentee voting will look different in Mississippi ahead of midterms", url: "https://www.supertalk.fm/in-person-absentee-voting-will-look-different-in-mississippi-ahead-of-midterms/" },
      { name: "Ballotpedia: Mississippi legislators enact citizenship checks for voter list maintenance, seven other election-related bills (April 20, 2026)", url: "https://news.ballotpedia.org/2026/04/20/mississippi-legislators-enact-citizenship-checks-for-voter-list-maintenance-seven-other-election-related-bills/" },
      { name: "WLOX: July 1: New Mississippi laws take effect today", url: "https://www.wlox.com/2026/07/01/july-1-new-mississippi-laws-take-effect-today/" },
      { name: "Magnolia Tribune: From teacher pay to illegal immigration: New laws set to take effect in Mississippi", url: "https://magnoliatribune.com/2026/06/29/from-teacher-pay-to-illegal-immigration-new-laws-set-to-take-effect-in-mississippi/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The procedures, deadlines and signing date are from the bill summary and history on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. Quotes, Sen. England's hometown and the voting window are from SuperTalk. The Wire did not contact the Hinds County circuit clerk, Rep. Sanford or the secretary of state's office before publication.",
  },
  {
    slug: "illegal-entry-state-crime-jails-ice",
    bill: "SB 2114",
    title: "Mississippi makes illegal entry a state crime and orders county jails to work with ICE",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-08",
    effective: "2026-07-01",
    effectiveNote: "The law repeals itself on July 1, 2028 unless lawmakers renew it.",
    topics: ["Public safety", "Local government"],
    oneSentence: "Entering Mississippi illegally is now a state crime with at least six months in prison, and county jails had to seek ICE agreements by Oct. 1.",
    whatItDoes: [
      "A person in the country illegally who is caught entering Mississippi from another country outside a lawful port of entry commits a misdemeanor, a lower-level crime. The minimum sentence is six months in prison, according to the bill summary the Wire read. The law also adds prison time for people in the country illegally who are convicted of other state crimes with a possible sentence of 12 months or more. The summary puts the add-on at two years or more for a nonviolent crime and three to five years for a violent or sex crime; Magnolia Tribune reported the violent-crime add-on as at least five years.",
      "Every county that runs a jail had to make a reasonable attempt to sign a 287(g) agreement with U.S. Immigration and Customs Enforcement, or ICE, by Oct. 1, 2026. A 287(g) agreement lets local officers perform some immigration enforcement under ICE supervision. Counties that have not signed must report to the Department of Public Safety every three months on why, and the attorney general can sue to force compliance.",
      "The Department of Public Safety must assign agents to immigration enforcement and seek its own 287(g) agreement within 120 days of July 1. Two companion laws passed the same day, according to the bill histories. HB 538 requires every state and local agency and public college to honor ICE detainers, requests to hold a person for immigration agents, and voids any sanctuary policy, a local rule that limits cooperation with immigration agents. SB 2322 makes out-of-state driver's licenses issued without proof of lawful presence invalid in Mississippi.",
    ],
    whyItHappened: [
      "Sen. Angela Burks Hill, a Republican who sponsored two of the three bills, said lawmakers were 'putting some teeth' in immigration laws, Magnolia Tribune reported. The Tribune wrote that when the ICE cooperation bill was introduced in mid-February, fewer than ten Mississippi localities had 287(g) agreements, and that by the time it wrote there were nearly 30.",
      "HB 538 extends Mississippi's existing ban on sanctuary policies to law enforcement agencies, the Tribune reported.",
    ],
    whatsBehindIt: [
      "Hill and Sen. Joseph Seymour sponsored SB 2114; Rep. Lee Yancey, a Republican, sponsored HB 538. All three bills went through conference committees, small groups from both chambers that settle one version, and Gov. Tate Reeves signed them April 8, according to the bill histories. Democrats, by and large, opposed each bill, and several Republicans questioned the reason and intent of some measures, the Tribune reported.",
      "Senate Minority Leader Derrick Simmons, a Democrat, said the state would do better to fund schools and health care. Sen. David Blount, a Democrat, called the license bill 'a bad bill on so many fronts.' The ACLU of Mississippi argued the original bill set no probable cause standard for an arrest and would lead to profiling of citizens. Its policy and advocacy manager, Lydia Grizzell, told the Tribune she could not confirm or deny whether the group would sue.",
    ],
    whatItCosts: [
      "The Wire could not find a fiscal note, the Legislature's own estimate of what a bill will cost, for any of the three bills. Democrats argued the plan leaves counties on the hook for jailing people held for immigration violations, Mississippi Today reported. The Wire could not find a published price for the DPS agents.",
      "The Wire's read: for an immigrant family, the cost is risk: a traffic stop that becomes an ICE referral, as the ACLU put it, and a license that may no longer be valid here.",
    ],
    whatChangesForYou: [
      "The Wire's read: if you are a citizen, little changes on the surface, though the ACLU argues profiling will reach citizens too. If you drive on an out-of-state license issued without proof of lawful presence, it is no longer valid here, and officers must cite you and refer you to ICE.",
      "If you work for a city, a county, a public college or the state, your agency must cooperate with ICE requests, and the attorney general can take it to court if it does not. Asylum, protection for people fleeing danger, and DACA approvals dated 2012 through 2021, a federal program for some people brought here as children, are defenses to the entry charge, according to the summary.",
    ],
    jackson: [
      "The law covers every county that runs a jail, so the Oct. 1 deadline applied in Hinds County; the Wire could not find whether the county sought an agreement or filed the required report. Jackson's police, Hinds County government and Jackson State University, a public university, all fall under HB 538's cooperation rules.",
    ],
    watchFor: [
      "The quarterly reports counties owe DPS, which will show who signed with ICE and who did not. DPS's own 287(g) agreement is due within 120 days of July 1, which falls at the end of October.",
      "A lawsuit: when the Tribune reported, the ACLU said it could not confirm or deny one, and the Wire did not search for later filings. And July 1, 2028, when SB 2114 repeals itself unless the Legislature renews it.",
    ],
    sources: [
      { name: "SB 2114 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2114-2026" },
      { name: "HB 538 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-HB538-2026" },
      { name: "SB 2322 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2322-2026" },
      { name: "Magnolia Tribune: New Mississippi laws aimed at curbing illegal immigration could face challenges from ACLU (via the Star-Herald)", url: "https://www.starherald.net/new-mississippi-laws-aimed-curbing-illegal-immigration-could-face-challenges-aclu-69e03b22eb06b" },
      { name: "Mississippi Today: What lived and died in the 2026 Mississippi legislative session (via DeSoto County News)", url: "https://desotocountynews.com/mississippi-news/what-lived-and-died-in-the-2026-mississippi-legislative-session/" },
      { name: "ACLU of Mississippi: SB 2114: Illegal immigration; criminalize under state law", url: "https://www.aclu-ms.org/?p=5684" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The penalties, deadlines and sunset date are from the bill summaries and histories on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers. Quotes are from Magnolia Tribune's report as published by the Star-Herald, which carries no date in the copy the Wire read. The ACLU of Mississippi's page on SB 2114 is an early-session update that calls the entry offense a felony and describes the bill before the conference committee. The tracker and the Tribune call it a misdemeanor, and the Wire has not read the enrolled text. The Wire did not contact the Hinds County Sheriff's Office, DPS, the sponsors or the ACLU before publication.",
  },
  {
    slug: "100-million-for-a-cancer-center-in-jackson",
    bill: "SB 2917",
    title: "The state is putting $100 million into a new cancer center in Jackson",
    session: "2026 Regular Session",
    becameLaw: "signed",
    signedOn: "2026-04-13",
    effective: "2026-04-13",
    effectiveNote: "The transfer takes effect with the law; the tracker's summary says the money can be spent once the Legislature appropriates it.",
    topics: ["Health care", "Taxes and budget", "Local government"],
    oneSentence: "A budget-transfer law sets aside $100 million for UMMC's planned cancer center on State Street, plus $253 million for lawmakers' local projects and $150 million for highways.",
    whatItDoes: [
      "The law creates a Cancer Center Fund and moves $100 million into it to help the University of Mississippi Medical Center build and equip a Cancer Center and Research Institute, according to the bill summary the Wire read. The summary says Finance and Administration can spend the money only after the Legislature appropriates it, meaning passes a bill releasing it, and that interest goes to the general fund, the state's main account. UMMC, Mississippi Today and SuperTalk all describe the $100 million as an appropriation already made; the Wire could not resolve that difference from its sources.",
      "The same bill moves money into more than a dozen other funds. The Wire's read: the biggest, a 2026 Local Improvements Projects Fund that gets $233 million now and $20 million on July 1, matches the $253 million 'Christmas tree' bill of lawmakers' district projects that Mississippi Today described. Transportation gets $150 million for capacity projects.",
      "Universities get $75.1 million for buildings and community colleges $40 million. Southern Miss gets $30 million for a science research building and Mississippi State $32 million for its veterinary school. Vicksburg National Military Park's visitor center gets $30 million, industrial site grants $43.5 million, and the Outdoor Stewardship Trust Fund $15 million.",
    ],
    whyItHappened: [
      "Mississippi's cancer death rate is 23% higher than the national average, Mississippi Today reported. Dr. LouAnn Woodward, UMMC's vice chancellor for health affairs, calls it the highest cancer mortality in the nation. About 16,000 Mississippians are diagnosed each year and roughly 6,500 die, SuperTalk reported. There are 73 National Cancer Institute-designated centers in the country and none in Mississippi, Louisiana or Arkansas; patients who want one travel to Alabama, Tennessee or Texas, Mississippi Today reported.",
      "UMMC is the only institution in Mississippi able to earn the designation, Woodward told the Senate Appropriations Committee in January, Mississippi Today reported. 'It's either us, or it doesn't happen,' she said. UMMC says a new building is the key to earning it, and the designation brings federal support and access to early clinical trials.",
    ],
    whatsBehindIt: [
      "By March 30 UMMC's campaign had raised $100 million of its $125 million goal, SuperTalk reported. The gifts included $25 million from Sandy and John Black, $10 million each from the Gertrude C. Ford Foundation and the Bower Foundation, and $5 million from C Spire. 'UMMC didn't just show up with their hand out,' Sen. Daniel Sparks, a Belmont Republican, told SuperTalk, 'so if you want to talk about skin in the game, they have it.'",
      "The House and Senate settled the bill in a conference committee, a small group from both chambers that works out one version; both chambers adopted its report April 2. Gov. Tate Reeves signed the bill April 13, according to the bill history. Senate Appropriations Chairman Briggs Hopson of Vicksburg and Finance Chairman Josh Harkins of Flowood had previously confirmed 'significant' funding, SuperTalk reported.",
    ],
    whatItCosts: [
      "The $100 million comes from the state's capital expenditure funds, SuperTalk reported; those are state accounts for one-time projects such as buildings. The whole building is estimated at $250 million, Mississippi Today reported. UMMC's campaign has raised $100 million toward $125 million, the state is adding $100 million, and the federal government gave $8.5 million for site preparation; by the Wire's arithmetic that is $208.5 million so far. The state also kept the center's annual operating appropriation at $9 million, a level set in 2024, Mississippi Today reported.",
      "As of the April reports the Wire read, the money was set aside but not yet spent. UMMC still has to earn the designation, which Dr. Rod Rocconi, the cancer center's director, told Mississippi Today could take up to a decade.",
    ],
    whatChangesForYou: [
      "The Wire found nothing that changes care at UMMC's existing clinics this year. UMMC planned to break ground later in 2026, Mississippi Today reported. Once open, UMMC says patients will get advanced therapies and clinical trials in Jackson instead of out of state.",
      "If your town or county was in the local projects list, that money is in the same law. The Wire has not yet read the list.",
    ],
    jackson: [
      "A five-story building of more than 250,000 square feet will sit on State Street across from the medical center, SuperTalk and Mississippi Today reported.",
    ],
    watchFor: [
      "The groundbreaking, which UMMC said would come later in 2026 with site work funded by the federal $8.5 million. The Wire has not confirmed a date.",
      "The project list for the $253 million local improvements fund, and whether any Jackson or Hinds County projects are in it. Recipients must report quarterly, and Finance and Administration must report twice a year.",
    ],
    sources: [
      { name: "SB 2917 summary and history (PolicyRisk bill tracker)", url: "https://policyrisk.com/state-bill/MS-SB2917-2026" },
      { name: "Mississippi Today: Reeves approves $100M for new UMMC cancer center (via DeSoto County News)", url: "https://desotocountynews.com/mississippi-news/reeves-approves-100m-for-new-ummc-cancer-center/" },
      { name: "SuperTalk: Mississippi lawmakers approve $100 million for new UMMC cancer center", url: "https://www.supertalk.fm/mississippi-lawmakers-approve-100-million-for-new-ummc-cancer-center/" },
      { name: "SuperTalk: Legislation directing $100 million to new UMMC cancer center signed into law", url: "https://www.supertalk.fm/legislation-directing-100-million-for-new-ummc-cancer-center-signed-into-law/" },
      { name: "UMMC Vice Chancellor's notes, April 17, 2026", url: "https://umc.edu/news/VCNotes/2026/04/17.html" },
      { name: "Mississippi Today: What lived and died in the 2026 Mississippi legislative session (via DeSoto County News)", url: "https://desotocountynews.com/mississippi-news/what-lived-and-died-in-the-2026-mississippi-legislative-session/" },
    ],
    author: "Jackson Wire Staff",
    date: "2026-10-09",
    note: "The fund list and the signing date are from the bill summary and history on PolicyRisk, a commercial bill tracker, which the Wire used because the Legislature's site and LegiScan refuse automated readers; the Wire has not read the enrolled bill or the local projects list. The tracker gives no effective date for the transfer, so the Wire used the signing date. The tracker says the fund can be spent only after a further appropriation, while UMMC, Mississippi Today and SuperTalk call the $100 million an appropriation, and the Wire could not resolve that. Mississippi Today's reports were read through DeSoto County News. Mississippi Today discloses that it receives funding from the Bower Foundation, one of the donors named here. The Wire did not contact UMMC or any lawmaker before publication.",
  },
];

function isPublished(l: Law): boolean {
  return l.date <= todayLocalIso();
}

// True when the slug belongs to a law entry that exists but is future-dated.
// The law page uses it to cap how long its not-found render is cached (see
// lib/not-found-cap.ts); an unknown slug returns false.
export function isScheduledLawSlug(slug: string): boolean {
  const law = LAWS.find((l) => l.slug === slug);
  return law !== undefined && !isPublished(law);
}

const memo = new WeakMap<Law, Law>();
function smartenLaw(law: Law): Law {
  const hit = memo.get(law);
  if (hit) return hit;
  const paras = (ps?: string[]) => ps?.map(smarten);
  const out: Law = {
    ...law,
    title: smarten(law.title),
    ...(law.officialTitle ? { officialTitle: smarten(law.officialTitle) } : {}),
    oneSentence: smarten(law.oneSentence),
    whatItDoes: law.whatItDoes.map(smarten),
    whyItHappened: law.whyItHappened.map(smarten),
    whatsBehindIt: law.whatsBehindIt.map(smarten),
    whatItCosts: law.whatItCosts.map(smarten),
    whatChangesForYou: law.whatChangesForYou.map(smarten),
    watchFor: law.watchFor.map(smarten),
  };
  if (law.jackson) out.jackson = paras(law.jackson);
  if (law.note) out.note = smarten(law.note);
  if (law.effectiveNote) out.effectiveNote = smarten(law.effectiveNote);
  memo.set(law, out);
  return out;
}

// Published laws, the most recently effective first; ties go to the most
// recently published entry.
export const getAllLaws = cache((): Law[] =>
  LAWS.filter(isPublished)
    .sort((a, b) => b.effective.localeCompare(a.effective) || b.date.localeCompare(a.date))
    .map(smartenLaw),
);

export const getLawBySlug = cache((slug: string): Law | undefined => {
  const law = LAWS.find((l) => l.slug === slug);
  return law && isPublished(law) ? smartenLaw(law) : undefined;
});

// The entries most like `entry`: those that share a topic with it come first,
// then the rest, each group in the order `entries` lists them. The law pages
// and the ruling pages (lib/rulings.ts) both use it.
export function relatedByTopic<T extends { slug: string; topics: LawTopic[] }>(
  entry: T,
  entries: T[],
  limit: number,
): T[] {
  const others = entries.filter((e) => e.slug !== entry.slug);
  const shared = others.filter((e) => e.topics.some((t) => entry.topics.includes(t)));
  return shared.concat(others.filter((e) => !shared.includes(e))).slice(0, limit);
}

export function getRelatedLaws(law: Law, limit = 3): Law[] {
  return relatedByTopic(law, getAllLaws(), limit);
}

// Newest entries by publication date, for the front-page rail.
export function getLatestLaws(limit = 3): Law[] {
  return [...getAllLaws()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

export function isInEffect(law: Law): boolean {
  return law.effective <= todayLocalIso();
}

// The Legislature's own bill history page. The site refuses automated
// readers, so this pattern (four-digit bill numbers, e.g. HB0003.xml) is
// unverified from here; confirm one live URL by hand if it ever 404s.
export function billHistoryUrl(law: Law): string {
  const m = law.bill.match(/^(HB|SB|HC|SC)\s*(\d+)$/i);
  const year = law.session.match(/\d{4}/)?.[0] ?? "2026";
  if (!m) return `https://billstatus.ls.state.ms.us/${year}/pdf/all_measures/allmsrs.xml`;
  const prefix = m[1].toUpperCase();
  return `https://billstatus.ls.state.ms.us/${year}/pdf/history/${prefix}/${prefix}${m[2].padStart(4, "0")}.xml`;
}

export function becameLawLabel(law: Law): string {
  switch (law.becameLaw) {
    case "without signature":
      return "Became law without the governor's signature";
    case "veto overridden":
      return "Became law after the Legislature overrode a veto";
    default:
      return "Signed by the governor";
  }
}
