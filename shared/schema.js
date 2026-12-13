// The content model for the whole site, shared by the server (seed + validation),
// the admin dashboard (forms are generated from it) and the public pages
// (built-in defaults when the server is unreachable, e.g. on GitHub Pages).
//
// Page → sections → { fields, images, limits }.
//   field types: text · textarea (blank line = new paragraph) · html (sanitised) · url · email
//   images: single slots, or `gallery: true` (capped by limits.maxCount)
//   limits: per-section upload rules the admin can change in Settings.
//           maxMB is hard-capped at 10 MB by the server whatever the setting says.
//
// Defaults below are the text already on the site (from the site-map deck).
// Where the deck has no content yet, the default says so plainly; nothing is invented.

export const HARD_MAX_MB = 10;

export const DEFAULT_LIMITS = { maxCount: 1, maxWidth: 1800, targetKB: 300, maxMB: 10 };

const img = (src, caption = '', alt = caption) => ({ src, caption, alt });
// a licensed photograph from Wikimedia Commons, with the credit its licence asks for
const place = (name, caption, author, licence, file) => ({
  ...img(`images/places/${name}.jpg`, caption),
  credit: `${author} · ${licence} · via Wikimedia Commons`,
  creditUrl: `https://commons.wikimedia.org/wiki/File:${file}`,
});
const TBA = 'To be added by the A.H. Wheeler team.';

export const PAGES = [
  {
    id: 'site', label: 'Site-wide', note: 'Header, footer and contact details shown on every page.',
    sections: [
      {
        id: 'site.contact', label: 'Contact details',
        fields: [
          { key: 'company', label: 'Company name', type: 'text', default: 'A.H. Wheeler & Co. Pvt. Ltd.' },
          { key: 'address', label: 'Office address', type: 'textarea', default: 'Registered office: to be added' },
          { key: 'email', label: 'Email', type: 'email', default: 'info@example.com' },
          { key: 'phone', label: 'Phone', type: 'text', default: '+91 00000 00000' },
        ],
      },
      {
        id: 'site.social', label: 'Social channels',
        fields: [
          { key: 'linkedin', label: 'LinkedIn URL', type: 'url', default: '' },
          { key: 'instagram', label: 'Instagram URL', type: 'url', default: '' },
          { key: 'facebook', label: 'Facebook URL', type: 'url', default: '' },
          { key: 'youtube', label: 'YouTube URL', type: 'url', default: '' },
        ],
      },
      {
        id: 'site.footer', label: 'Footer & “Share your story” band',
        fields: [
          { key: 'tagline', label: 'Tagline', type: 'text', default: 'A legacy carried forward.' },
          { key: 'sub', label: 'Line under tagline', type: 'text', default: 'A.H. Wheeler & Co. · India’s railway booksellers since 1877' },
          { key: 'shareTitle', label: 'Share band heading', type: 'text', default: 'Help us carry the archive forward.' },
          { key: 'shareText', label: 'Share band text', type: 'textarea', default: 'Bought your first book at a Wheeler stall? Worked at one, or kept an old letter or photograph? Contribute it to the A.H. Wheeler archive.' },
        ],
        images: [{ key: 'logo', label: 'Logo', default: img('images/logo-wheeler.jpg', 'Wheeler · Estd. 1877') }],
        limits: { maxWidth: 900, targetKB: 120 },
      },
    ],
  },

  {
    id: 'home', label: 'Home / Landing', path: 'index.html',
    sections: [
      {
        id: 'home.hero', label: 'Hero · the bookstall',
        fields: [
          { key: 'eyebrow', label: 'Small line above title', type: 'text', default: 'Railway Bookstalls · Since 1877' },
          { key: 'title', label: 'Title', type: 'text', default: 'India Read Between Stations.' },
          { key: 'sub', label: 'Sub-text (leave empty to hide)', type: 'textarea', default: 'Every platform had a Wheeler stall. Open its glass and a century and a half of the journey comes out.' },
          { key: 'cue', label: 'Scroll hint', type: 'text', default: 'Scroll to open the stall' },
          { key: 'reelLabel', label: 'Line shown above the photo slideshow (leave empty to hide)', type: 'text', default: 'From the A.H. Wheeler archive' },
        ],
        images: [{
          key: 'places', label: 'Famous places: the backlit band above the stall windows. It runs round the stall as one strip and moves with the scroll, in this order, then repeats (landscape photos, shown at about 2.2:1)', gallery: true,
          // Photographs from Wikimedia Commons; their licences require the credit shown on the page.
          default: [
            place('india-gate', 'India Gate · New Delhi', 'Nikhilb239', 'CC BY-SA 4.0', 'India_Gate,_New_Delhi_from_West.jpg'),
            place('gateway-of-india', 'Gateway of India · Mumbai', 'Joe Ravi', 'CC BY-SA 3.0', 'Gateway_Of_India.jpg'),
            place('taj-mahal', 'Taj Mahal · Agra', 'Yann; edited by King of Hearts', 'CC BY-SA 4.0', 'Taj_Mahal,_Agra,_India_edit2.jpg'),
            place('victoria-memorial', 'Victoria Memorial · Kolkata', 'Bernard Gagnon', 'CC BY-SA 3.0', 'Victoria_Memorial,_Kolkata_-_West_facade_02.jpg'),
            place('meenakshi-temple', 'Meenakshi Temple · Madurai', 'Richard Mortel', 'CC BY 2.0', 'Gopuram_of_the_Meenakshi_Temple_at_Madurai.jpg'),
            place('hawa-mahal', 'Hawa Mahal · Jaipur', 'Chainwit.', 'CC BY-SA 4.0', 'Hawa_Mahal_east_facade_(14-07-2022).jpg'),
            place('golden-temple', 'Golden Temple · Amritsar', 'Bernard Gagnon', 'CC BY-SA 4.0', 'Golden_Temple,_Amritsar_02.jpg'),
            place('charminar', 'Charminar · Hyderabad', 'IcyB201299', 'CC BY-SA 4.0', 'A_Landscape_shot_of_the_Charminar.jpg'),
            place('konark-sun-temple', 'Konark Sun Temple · Odisha', 'Joydeep Chakraborty', 'CC BY-SA 4.0', 'Konark_Sun_Temple_Puri_district,_Odisha,_India.jpg'),
            place('mysore-palace', 'Mysore Palace · Mysuru', 'Prankrishna Borgohain', 'CC BY-SA 4.0', 'Mysore_Palace_Front_View.jpg'),
            place('mahabodhi-temple', 'Mahabodhi Temple · Bodh Gaya', 'Amitabha Gupta', 'CC BY 4.0', 'Mahabodhi_temple_at_Bodhgaya_in_Bihar_08.jpg'),
            place('kochi-fishing-nets', 'Chinese Fishing Nets · Kochi', 'Krissubh', 'CC BY-SA 4.0', 'Chinese_Fishing_Nets_Fort_Cochi_by_KS.jpg'),
            place('rani-ki-vav', 'Rani ki Vav · Patan', 'Bernard Gagnon', 'CC BY-SA 3.0', 'Rani_ki_vav_02.jpg'),
            place('kamakhya-temple', 'Kamakhya Temple · Guwahati', 'Devkmaravi', 'CC BY-SA 4.0', 'Kamakhya_Temple_-_DEV_8829.jpg'),
            place('sanchi-stupa', 'Great Stupa · Sanchi', 'DrAbyS', 'CC BY-SA 4.0', 'The_Great_Sanchi_Stupa.jpg'),
            place('bom-jesus', 'Basilica of Bom Jesus · Goa', 'Aviatorjk', 'CC BY-SA 3.0', 'Basilica_of_Bom_Jesus_1_(Old_Goa).jpg'),
            place('thiksey-monastery', 'Thiksey Monastery · Ladakh', 'Bernard Gagnon', 'CC BY-SA 4.0', 'Thiksey_Monastery,_Ladakh_01.jpg'),
            place('varanasi-ghats', 'Ghats of Varanasi · Uttar Pradesh', 'Marcin Białek', 'CC BY-SA 3.0', 'Varanasi_Munshi_Ghat3.jpg'),
            place('christ-church-shimla', 'Christ Church · Shimla', 'PranjalMehta11997', 'CC BY-SA 4.0', 'Chrisy_Church,_Shimla.jpg'),
            place('ujjayanta-palace', 'Ujjayanta Palace · Agartala', 'Kingshuk Mondal', 'CC BY 4.0', 'Ujjayanta_Palace_as_seen_from_the_midpoint_of_the_avenue_02.JPG'),
            place('ajanta-caves', 'Ajanta Caves · Maharashtra', 'SUPADHYAYK', 'CC BY-SA 4.0', 'AJANTA_CAVES_ROUND.jpg'),
            place('kedarnath-temple', 'Kedarnath Temple · Uttarakhand', 'Rohit Sharma', 'CC BY-SA 4.0', 'Kedarnath_temple,_Uttrakhand_04.jpg'),
            place('rumtek-monastery', 'Rumtek Monastery · Sikkim', 'flowcomm', 'CC BY 2.0', 'Rumtek_Monastery_(8064724568).jpg'),
            place('lepakshi-temple', 'Veerabhadra Temple · Lepakshi', 'Muraliuttarkar', 'CC BY-SA 4.0', 'Monument_mandapa.jpg'),
            place('martand-sun-temple', 'Martand Sun Temple · Kashmir', 'Varun Shiv Kapur', 'CC BY 2.0', 'Martand_Sun_Temple_Central_shrine_(6133772365).jpg'),
            place('brahma-sarovar', 'Brahma Sarovar · Kurukshetra', 'Ratnadeep Chaskar', 'Public domain', 'Brahma_Sarovar.JPG'),
            place('tawang-monastery', 'Tawang Monastery · Arunachal Pradesh', 'Trideep Dutta Photography', 'CC BY-SA 4.0', 'The_Tawang_Monastery.jpg'),
            place('bhoramdeo-temple', 'Bhoramdeo Temple · Chhattisgarh', 'Ms Sarah Welch', 'CC BY-SA 4.0', '11th_century_Bhoramdeo_temple_Kawardha,_Chhattisgarh_-_139.jpg'),
            place('kangla-fort', 'Kangla Fort · Imphal', 'Ishani Nath', 'CC BY-SA 4.0', 'The_Kangla_Fort_,_Manipur.jpg'),
          ],
        }, {
          key: 'reel', label: 'Photo reel: shown three at a time, like slides, when the stall opens; the next three come up every 10 seconds', gallery: true,
          default: [
            img('images/hist-stall.jpg', 'An A.H. Wheeler stall, moving through the ages'),
            img('images/ms-1877.jpg', 'Émile Edward Moreau'),
            img('images/ms-1950.jpg', 'Wheeler’s beginning: the table stalls'),
            img('images/hist-network.jpg', 'The Wheeler bookstall network'),
            img('images/ms-1922.jpg', 'T.K. Banerjee'),
            img('images/ms-1961.jpg', 'An A.H. Wheeler stall on the platform'),
            img('images/hist-family.jpg', 'The Banerjee family legacy'),
            img('images/hist-shastri.jpg', 'Hon. Lal Bahadur Shastri visiting A.H. Wheeler'),
            img('images/ms-1993.jpg', 'The A.H. Wheeler family and staff'),
            img('images/ms-2004.jpg', 'A.H. Wheeler & Co. Pvt. Ltd. bookstall'),
            img('images/ms-2017.jpg', 'A reinvented A.H. Wheeler stall'),
            img('images/ms-2026-stalls.jpg', 'An A.H. Wheeler bookstall, Mumbai'),
            img('images/ms-2026-group.jpg', 'Wheelers: new ventures and the A.H. Group'),
          ],
        }],
        limits: { maxCount: 18, maxWidth: 1000, targetKB: 160 },
      },
      {
        id: 'home.history', label: 'History & Legacy: built-in chapters I–III, figures, generations', note: 'More chapters can be added under History chapters; they appear after these three.',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'In Service of the Nation' },
          { key: 'lede', label: 'Introduction', type: 'textarea', default: 'The journey of India’s oldest railway bookseller began in the late nineteenth century, with a personal collection of books placed at Allahabad Railway Station.' },
          { key: 'originTitle', label: 'I · Origins: heading', type: 'text', default: 'Railway stations as centres of knowledge' },
          { key: 'originText', label: 'I · Origins: text', type: 'textarea', default: 'Émile Edward Moreau, a French representative of Bird & Company posted in Allahabad, placed a personal collection of books at Allahabad Railway Station. The idea soon grew into a simple but powerful belief: railway stations could be centres of knowledge.\n\nTo navigate the realities of British India as a French citizen, Moreau partnered with the English bookseller Arthur Henry Wheeler, and the company took the name it carries today. What started with one bookstall in Allahabad soon spread to Delhi, Bombay and Calcutta, bringing books, newspapers and magazines within reach of every railway traveller.' },
          { key: 'familyTitle', label: 'II · Family: heading', type: 'text', default: 'A legacy carried forward' },
          { key: 'familyText', label: 'II · Family: text', type: 'textarea', default: 'In January 1899, Tinkari Kumar Banerjee (T.K. Banerjee) joined A.H. Wheeler’s Calcutta office, a moment that would shape the company’s next century. Moved to the Allahabad headquarters and appointed Special Partner, he expanded the business into regional-language literature, using India’s growing railway network to connect readers across the country. Under his leadership the bookstalls grew to nearly 315 railway stations.\n\nIn 1938 Moreau transferred the goodwill and ownership of A.H. Wheeler & Company to T.K. Banerjee. He left India in 1940 and passed away soon after, making A.H. Wheeler a wholly Indian-owned and Indian-managed enterprise.' },
          { key: 'nationQuote', label: 'III · Nation: quote', type: 'textarea', default: 'This railway network became a channel for ideas, carrying nationalist literature and news of the Satyagrahas across the country.' },
          { key: 'nationText', label: 'III · Nation: text', type: 'textarea', default: 'The contribution of A.H. Wheeler extended beyond education into the broader national movement. During India’s freedom struggle, the Banerjee family’s own home in Allahabad offered refuge to freedom fighters, including Netaji Subhas Chandra Bose.' },
          { key: 'fact1', label: 'Figure 1 (number | label)', type: 'text', default: '1877 | The first bookstall, Allahabad' },
          { key: 'fact2', label: 'Figure 2 (number | label)', type: 'text', default: '~315 | Railway stations served under T.K. Banerjee' },
          { key: 'fact3', label: 'Figure 3 (number | label)', type: 'text', default: '1938 | Ownership passes to T.K. Banerjee' },
          { key: 'fact4', label: 'Figure 4 (number | label)', type: 'text', default: '4 | Generations of the Banerjee family' },
          { key: 'gen1', label: 'Generation I (names | note)', type: 'text', default: 'T.K. Banerjee | Joined 1899 · owner from 1938' },
          { key: 'gen2', label: 'Generation II (names | note)', type: 'text', default: 'Anukul Chandra & Rajendranath Banerjee | From 1944 · education, sports, public welfare' },
          { key: 'gen3', label: 'Generation III (names | note)', type: 'text', default: 'Pradeep, Alok, Prabir, Subir & Prashanto Banerjee | The third generation' },
          { key: 'gen4', label: 'Generation IV (names | note)', type: 'text', default: 'Amit, Jayant, Ranjit & Debashish Banerjee | Steering A.H. Wheeler into the future' },
        ],
        images: [
          { key: 'stall', label: 'Origins photograph', default: img('images/hist-stall.jpg', 'An A.H. Wheeler stall, moving through the ages') },
          { key: 'family', label: 'Family photograph', default: img('images/hist-family.jpg', 'The Banerjee family legacy') },
          { key: 'shastri', label: 'Second family photograph', default: img('images/hist-shastri.jpg', 'Hon. Lal Bahadur Shastri visiting A.H. Wheeler') },
          { key: 'network', label: 'Network map', default: img('images/hist-network.jpg', 'The Wheeler bookstall network') },
        ],
        limits: { maxWidth: 1600, targetKB: 260 },
      },
      {
        id: 'home.milestones', label: 'Milestones preview',
        note: 'The milestones themselves are edited under Milestones.',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Wheeler Through the Ages' },
          { key: 'intro', label: 'Sub-heading', type: 'text', default: '150 years of the journey, one station at a time.' },
        ],
      },
    ],
  },

  {
    id: 'about', label: 'About Us', path: 'about.html',
    sections: [
      {
        id: 'about.intro', label: 'Introduction',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'About A.H. Wheeler' },
          { key: 'text', label: 'Introduction', type: 'html', default: '<p>A concise introduction to the organisation: its origins and evolution, publishing and railway heritage, the group today, its current business presence and the values guiding its next chapter.</p>' },
        ],
        images: [{ key: 'cover', label: 'Cover image', default: img('images/ms-2004.jpg', 'A.H. Wheeler & Co. Pvt. Ltd. bookstall') }],
      },
      {
        id: 'about.today', label: 'A.H. Wheeler Group today',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'The group today' },
          { key: 'body', label: 'Text', type: 'html', default: `<p>Current business and footprint. ${TBA}</p>` },
        ],
        images: [{ key: 'gallery', label: 'Photographs', gallery: true, default: [img('images/ms-2026-group.jpg', 'Wheelers: new ventures and the A.H. Group'), img('images/ms-2017.jpg', 'A reinvented A.H. Wheeler stall')] }],
        limits: { maxCount: 6 },
      },
      {
        id: 'about.issues', label: 'Issues & challenges',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Issues & challenges' },
          { key: 'summary', label: 'Card summary', type: 'textarea', default: 'An overview of the key issues A.H. Wheeler is navigating today.' },
          { key: 'body', label: 'Full page text', type: 'html', default: `<p>${TBA}</p>` },
        ],
        images: [{ key: 'cover', label: 'Card image', default: img('images/ms-2026-stalls.jpg', 'An A.H. Wheeler bookstall, Mumbai') }],
      },
      {
        id: 'about.csr', label: 'CSR & philanthropy',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'CSR & philanthropy' },
          { key: 'summary', label: 'Card summary', type: 'textarea', default: 'A snapshot of the organisation’s community initiatives and philanthropic work.' },
          { key: 'body', label: 'Full page text', type: 'html', default: `<p>${TBA}</p>` },
        ],
        images: [{ key: 'gallery', label: 'Photographs', gallery: true, default: [img('images/ms-1993.jpg', 'The A.H. Wheeler family and staff')] }],
        limits: { maxCount: 8 },
      },
    ],
  },

  {
    id: 'history', label: 'History & Legacy page', path: 'history.html',
    sections: [
      {
        id: 'history.intro', label: 'Introduction',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Our Story' },
          { key: 'lede', label: 'Introduction', type: 'textarea', default: 'The journey of India’s oldest railway bookseller, from a personal collection of books at Allahabad Railway Station to a name carried by four generations.' },
        ],
        images: [{ key: 'cover', label: 'Cover image', default: img('images/hist-stall.jpg', 'An A.H. Wheeler stall, moving through the ages') }],
      },
      {
        id: 'history.origins', label: 'Chapter · Origin & evolution',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Origin & evolution' },
          { key: 'body', label: 'Text', type: 'html', default: '<p>The journey of India’s oldest railway bookseller, A.H. Wheeler, began in the late 19th century, when Émile Edward Moreau, a French representative of Bird &amp; Company posted in Allahabad, placed a personal collection of books at Allahabad Railway Station. This idea soon grew into a simple but powerful belief: railway stations could be centres of knowledge.</p><p>To navigate the realities of British India as a French citizen, Moreau partnered with English bookseller Arthur Henry Wheeler, and the company took the name it carries today. What started with one bookstall in Allahabad soon spread to Delhi, Bombay and Calcutta, bringing books, newspapers and magazines within reach of every railway traveller.</p>' },
        ],
        images: [{ key: 'gallery', label: 'Photographs', gallery: true, default: [img('images/ms-1877.jpg', 'Émile Edward Moreau'), img('images/ms-1950.jpg', 'Wheeler’s beginning: the table stalls')] }],
        limits: { maxCount: 6 },
      },
      {
        id: 'history.people', label: 'Chapter · People & family legacy',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'A legacy carried forward by the Banerjee family' },
          { key: 'body', label: 'Text', type: 'html', default: '<p>In January 1899, Tinkari Kumar Banerjee (T.K. Banerjee) joined A.H. Wheeler’s Calcutta office, a moment that would shape the company’s next century. Moved to the Allahabad headquarters and appointed Special Partner, T.K. Banerjee expanded the business’s reach into regional-language literature, using India’s growing railway network to connect readers across the country. Under his leadership, A.H. Wheeler’s bookstalls grew to nearly 315 railway stations, creating local livelihoods along the way.</p><p>In 1938, Moreau transferred the goodwill and ownership of A.H. Wheeler &amp; Company to T.K. Banerjee. He left India in 1940 and passed away soon after, which made A.H. Wheeler a wholly Indian-owned and Indian-managed enterprise.</p><p>Following T.K. Banerjee’s death in 1944, his sons Anukul Chandra and Rajendranath Banerjee took the business forward, extending the family’s commitment into education, sports and public welfare. The third generation: Pradeep, Alok, Prabir, Subir and Prashanto Banerjee. Today, the fourth generation, Amit, Jayant, Ranjit and Debashish Banerjee, continues the family’s stewardship, steering A.H. Wheeler into the future while staying rooted in its founding values.</p>' },
        ],
        images: [{ key: 'gallery', label: 'Photographs', gallery: true, default: [img('images/hist-family.jpg', 'The Banerjee family legacy'), img('images/ms-1922.jpg', 'T.K. Banerjee'), img('images/hist-shastri.jpg', 'Hon. Lal Bahadur Shastri visiting A.H. Wheeler')] }],
        limits: { maxCount: 8 },
      },
      {
        id: 'history.culture', label: 'Chapter · Publishing & cultural role',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'In service of the nation' },
          { key: 'body', label: 'Text', type: 'html', default: '<p>The contribution of A.H. Wheeler extended beyond education into the broader national movement. During India’s freedom struggle, this railway network became a channel for ideas, carrying nationalist literature and news of the Satyagrahas across the country. The Banerjee family’s own home in Allahabad offered refuge to freedom fighters, including Netaji Subhas Chandra Bose.</p>' },
        ],
        images: [{ key: 'gallery', label: 'Photographs', gallery: true, default: [img('images/hist-network.jpg', 'The Wheeler bookstall network')] }],
        limits: { maxCount: 6 },
      },
    ],
  },

  {
    id: 'timeline', label: 'Timeline page', path: 'timeline.html',
    note: 'The milestones themselves are edited under Milestones.',
    sections: [
      {
        id: 'timeline.intro', label: 'Introduction',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Timeline & Milestones' },
          { key: 'lede', label: 'Introduction', type: 'textarea', default: 'One hundred and fifty years of A.H. Wheeler, from 1877 to 2027, station by station.' },
        ],
      },
    ],
  },

  {
    id: 'chronicles', label: 'Chronicles page', path: 'chronicles.html',
    note: 'Photographs, videos, testimonies and letters are added under Chronicles.',
    sections: [
      {
        id: 'chronicles.intro', label: 'Introduction',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Chronicles' },
          { key: 'lede', label: 'Introduction', type: 'textarea', default: 'Stories that travel through time: photographs, films, testimonies and letters from the A.H. Wheeler archive.' },
          { key: 'photo', label: 'Photographs: description', type: 'text', default: 'Historic stations, bookstalls, people, events and ephemera.' },
          { key: 'video', label: 'Videos: description', type: 'text', default: 'Interviews, archival footage, event films, oral histories and testimonies.' },
          { key: 'testimony', label: 'Testimonies: description', type: 'text', default: 'First-person memories from employees, readers, partners and families.' },
          { key: 'letter', label: 'Letters & papers: description', type: 'text', default: 'Correspondence, records, newspaper clippings and historic documents.' },
        ],
      },
    ],
  },

  {
    id: 'news', label: 'News page', path: 'news.html',
    note: 'News stories are added under News.',
    sections: [
      {
        id: 'news.intro', label: 'Introduction',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'A.H. Wheeler in the news' },
          { key: 'lede', label: 'Introduction', type: 'textarea', default: 'Stories, interviews and announcements documenting the organisation’s journey and present-day developments, each linked to its original source.' },
        ],
      },
    ],
  },

  {
    id: 'share', label: 'Share Your Story page', path: 'share.html',
    sections: [
      {
        id: 'share.intro', label: 'Form page',
        fields: [
          { key: 'title', label: 'Heading', type: 'text', default: 'Share your story' },
          { key: 'lede', label: 'Introduction', type: 'textarea', default: 'Written stories, photographs and videos are all welcome. Every submission is reviewed by our editors before it is placed in the archive.' },
          { key: 'consent', label: 'Consent text', type: 'textarea', default: 'I confirm this is my own material, or I have the right to share it, and I give A.H. Wheeler & Co. permission to publish it in the archive and on this website.' },
          { key: 'thanks', label: 'Thank-you message', type: 'textarea', default: 'Thank you. Your story has reached our editors; they will review it before it joins the archive.' },
        ],
      },
    ],
  },
];

// Upload rules for the collections (not tied to one page section)
export const COLLECTIONS = {
  news: { label: 'News stories', limits: { maxCount: 12, maxWidth: 1600, targetKB: 250 } },
  chapters: { label: 'History chapters', limits: { maxCount: 4, maxWidth: 1600, targetKB: 260 } },
  milestones: { label: 'Milestones', limits: { maxCount: 8, maxWidth: 1600, targetKB: 250 } },
  chronicles: { label: 'Chronicles', limits: { maxCount: 20, maxWidth: 2000, targetKB: 350 } },
  submissions: { label: 'Visitor submissions', limits: { maxCount: 4, maxWidth: 2000, targetKB: 400 } },
};

export const SECTIONS = Object.fromEntries(PAGES.flatMap((p) => p.sections.map((s) => [s.id, { ...s, page: p.id }])));

export const limitsFor = (section, overrides = {}) => {
  const l = { ...DEFAULT_LIMITS, ...(section?.limits || {}), ...overrides };
  l.maxMB = Math.min(HARD_MAX_MB, Math.max(0.1, Number(l.maxMB) || HARD_MAX_MB));
  return l;
};

// Default content for every section: { fields: {key: value}, images: {key: image | image[]} }
export function defaultContent() {
  const out = {};
  for (const s of Object.values(SECTIONS)) {
    out[s.id] = {
      fields: Object.fromEntries((s.fields || []).map((f) => [f.key, f.default ?? ''])),
      images: Object.fromEntries((s.images || []).map((i) => [i.key, structuredClone(i.default ?? (i.gallery ? [] : null))])),
    };
  }
  return out;
}

export const NEWS_TYPES = {
  coverage: { label: 'Media coverage', cta: 'Open original story' },
  interview: { label: 'Interview / feature', cta: 'Watch / read interview' },
  press: { label: 'Press release', cta: 'Read press release' },
};

export const CHRONICLE_KINDS = {
  photo: 'Photographs',
  video: 'Videos & oral histories',
  testimony: 'Testimonies',
  letter: 'Letters & papers',
};

export const CHAPTER_THEMES = { paper: 'Paper (light)', maroon: 'Maroon (dark, for a quotation)' };

// Extra history chapters added from the admin. They follow the three built-in chapters
// (home.history + history.origins/people/culture) on the home cube and the History page.
export const DEFAULT_CHAPTERS = [];

// Milestones from the site-map deck. Only 1877, 1922 and 2027 have descriptions so far.
export const DEFAULT_MILESTONES = [
  { year: '1877', title: 'Émile Edward Moreau and the beginning of the legacy', summary: 'A personal collection of books placed at Allahabad Railway Station grows into a bookselling partnership with Arthur Henry Wheeler, and a name India still knows.', image: img('images/ms-1877.jpg', 'Émile Edward Moreau') },
  { year: '1922', title: 'T.K. Banerjee becomes a partner at A.H. Wheeler', summary: 'Having joined the Calcutta office in 1899, Tinkari Kumar Banerjee takes Wheeler into regional-language literature along India’s growing railway network.', image: img('images/ms-1922.jpg', 'T.K. Banerjee') },
  { year: '1950', title: 'A new era of ownership', summary: '', image: img('images/ms-1950.jpg', 'Wheeler’s beginning: the table stalls') },
  { year: '1961', title: 'Evolving railway partnerships', summary: '', image: img('images/ms-1961.jpg', 'An A.H. Wheeler stall on the platform') },
  { year: '1993', title: 'Celebrating 115 years of legacy', summary: '', image: img('images/ms-1993.jpg', 'The A.H. Wheeler family and staff') },
  { year: '2004', title: 'Changing railway policies', summary: '', image: img('images/ms-2004.jpg', 'A.H. Wheeler & Co. Pvt. Ltd. bookstall') },
  { year: '2017', title: 'Reinventing the retail experience', summary: '', image: img('images/ms-2017.jpg', 'A reinvented A.H. Wheeler stall') },
  { year: '2026', title: 'Closure of 55 stalls in Mumbai', summary: '', image: img('images/ms-2026-stalls.jpg', 'An A.H. Wheeler bookstall, Mumbai') },
  { year: '2026', title: 'New ventures and the A.H. Group', summary: '', image: img('images/ms-2026-group.jpg', 'Wheelers: new ventures and the A.H. Group') },
  { year: '2027', title: 'Celebrating 150 years of legacy', summary: 'From one bookstall at Allahabad in 1877 to 2027: a century and a half on India’s railway platforms.', image: { ...img('images/logo-wheeler.jpg', 'Wheeler · Estd. 1877'), fit: 'contain' } },
].map((m, i) => ({ id: `ms${i + 1}`, body: '', gallery: [], published: true, ...m }));

// Archive photographs already on the site, seeded as Chronicles entries.
export const DEFAULT_CHRONICLES = [
  ['images/hist-stall.jpg', 'An A.H. Wheeler stall, moving through the ages'],
  ['images/hist-family.jpg', 'The Banerjee family legacy'],
  ['images/hist-shastri.jpg', 'Hon. Lal Bahadur Shastri visiting A.H. Wheeler'],
  ['images/hist-network.jpg', 'The Wheeler bookstall network'],
  ['images/ms-1877.jpg', 'Émile Edward Moreau'],
  ['images/ms-1922.jpg', 'T.K. Banerjee'],
  ['images/ms-1950.jpg', 'Wheeler’s beginning: the table stalls'],
  ['images/ms-1993.jpg', 'The A.H. Wheeler family and staff'],
].map(([src, title], i) => ({
  id: `ch${i + 1}`, kind: 'photo', title, date: '', text: '', author: '', relation: '',
  media: [img(src, title)], videoUrl: '', published: true, featured: i === 0,
}));
