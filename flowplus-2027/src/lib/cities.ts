/** Bundled so no birth detail is ever sent to a geocoding service. Longitude is all solar time needs. */
export interface City { slug: string; en: string; zh: string; land: string; landZh: string; lon: number; zone: string }

const LANDS: Record<string, [string, string]> = {
  my: ['Malaysia', '马来西亚'], sg: ['Singapore', '新加坡'], cn: ['China', '中国'], hk: ['Hong Kong', '香港'], mo: ['Macau', '澳门'],
  tw: ['Taiwan', '台湾'], id: ['Indonesia', '印尼'], th: ['Thailand', '泰国'], vn: ['Vietnam', '越南'], ph: ['Philippines', '菲律宾'],
  kh: ['Cambodia', '柬埔寨'], mm: ['Myanmar', '缅甸'], bn: ['Brunei', '文莱'], jp: ['Japan', '日本'], kr: ['South Korea', '韩国'],
  in: ['India', '印度'], lk: ['Sri Lanka', '斯里兰卡'], bd: ['Bangladesh', '孟加拉'], pk: ['Pakistan', '巴基斯坦'], np: ['Nepal', '尼泊尔'],
  ae: ['UAE', '阿联酋'], sa: ['Saudi Arabia', '沙特阿拉伯'], qa: ['Qatar', '卡塔尔'], il: ['Israel', '以色列'], tr: ['Turkey', '土耳其'],
  au: ['Australia', '澳大利亚'], nz: ['New Zealand', '新西兰'], gb: ['United Kingdom', '英国'], ie: ['Ireland', '爱尔兰'],
  fr: ['France', '法国'], de: ['Germany', '德国'], nl: ['Netherlands', '荷兰'], be: ['Belgium', '比利时'], ch: ['Switzerland', '瑞士'],
  at: ['Austria', '奥地利'], it: ['Italy', '意大利'], es: ['Spain', '西班牙'], pt: ['Portugal', '葡萄牙'], dk: ['Denmark', '丹麦'],
  se: ['Sweden', '瑞典'], no: ['Norway', '挪威'], fi: ['Finland', '芬兰'], pl: ['Poland', '波兰'], cz: ['Czechia', '捷克'],
  gr: ['Greece', '希腊'], hu: ['Hungary', '匈牙利'], ru: ['Russia', '俄罗斯'], ua: ['Ukraine', '乌克兰'],
  us: ['United States', '美国'], ca: ['Canada', '加拿大'], mx: ['Mexico', '墨西哥'], br: ['Brazil', '巴西'], ar: ['Argentina', '阿根廷'],
  cl: ['Chile', '智利'], co: ['Colombia', '哥伦比亚'], pe: ['Peru', '秘鲁'], za: ['South Africa', '南非'], ng: ['Nigeria', '尼日利亚'],
  ke: ['Kenya', '肯尼亚'], eg: ['Egypt', '埃及'], ma: ['Morocco', '摩洛哥'], gh: ['Ghana', '加纳'],
}

// land | zone | English, Chinese, longitude; ...
const DATA = `
my|Asia/Kuala_Lumpur|Kuala Lumpur,吉隆坡,101.69;Petaling Jaya,八打灵再也,101.61;Shah Alam,莎阿南,101.53;Klang,巴生,101.45;George Town (Penang),槟城乔治市,100.33;Butterworth,北海,100.36;Ipoh,怡保,101.09;Taiping,太平,100.74;Johor Bahru,新山,103.74;Batu Pahat,峇株巴辖,102.93;Muar,麻坡,102.57;Melaka,马六甲,102.25;Seremban,芙蓉,101.94;Kuantan,关丹,103.33;Alor Setar,亚罗士打,100.37;Sungai Petani,双溪大年,100.49;Kota Bharu,哥打巴鲁,102.24;Kuala Terengganu,瓜拉登嘉楼,103.14
my|Asia/Kuching|Kuching,古晋,110.34;Sibu,诗巫,111.83;Miri,美里,113.99;Bintulu,民都鲁,113.03;Kota Kinabalu,亚庇,116.07;Sandakan,山打根,118.12;Tawau,斗湖,117.89
sg|Asia/Singapore|Singapore,新加坡,103.82
cn|Asia/Shanghai|Beijing,北京,116.41;Shanghai,上海,121.47;Guangzhou,广州,113.26;Shenzhen,深圳,114.06;Tianjin,天津,117.2;Chongqing,重庆,106.55;Chengdu,成都,104.07;Hangzhou,杭州,120.16;Nanjing,南京,118.8;Wuhan,武汉,114.3;Xi'an,西安,108.94;Suzhou,苏州,120.58;Xiamen,厦门,118.09;Fuzhou,福州,119.3;Quanzhou,泉州,118.68;Shantou,汕头,116.68;Dongguan,东莞,113.75;Foshan,佛山,113.12;Changsha,长沙,112.94;Zhengzhou,郑州,113.63;Jinan,济南,117.12;Qingdao,青岛,120.38;Dalian,大连,121.61;Shenyang,沈阳,123.43;Harbin,哈尔滨,126.53;Changchun,长春,125.32;Kunming,昆明,102.83;Guiyang,贵阳,106.63;Nanning,南宁,108.37;Haikou,海口,110.2;Hefei,合肥,117.23;Nanchang,南昌,115.86;Taiyuan,太原,112.55;Lanzhou,兰州,103.83;Hohhot,呼和浩特,111.75;Ningbo,宁波,121.55;Wenzhou,温州,120.7;Wuxi,无锡,120.31;Urumqi,乌鲁木齐,87.62
hk|Asia/Hong_Kong|Hong Kong,香港,114.17
mo|Asia/Macau|Macau,澳门,113.54
tw|Asia/Taipei|Taipei,台北,121.56;New Taipei,新北,121.46;Taichung,台中,120.68;Tainan,台南,120.21;Kaohsiung,高雄,120.3;Hsinchu,新竹,120.97
id|Asia/Jakarta|Jakarta,雅加达,106.85;Bandung,万隆,107.62;Surabaya,泗水,112.75;Medan,棉兰,98.67;Semarang,三宝垄,110.42;Yogyakarta,日惹,110.37;Batam,峇淡,104.03
id|Asia/Pontianak|Pontianak,坤甸,109.34
id|Asia/Makassar|Denpasar (Bali),登巴萨（巴厘岛）,115.22;Makassar,望加锡,119.43
th|Asia/Bangkok|Bangkok,曼谷,100.5;Chiang Mai,清迈,98.99;Phuket,普吉,98.39;Hat Yai,合艾,100.47
vn|Asia/Ho_Chi_Minh|Ho Chi Minh City,胡志明市,106.63;Hanoi,河内,105.83;Da Nang,岘港,108.22
ph|Asia/Manila|Manila,马尼拉,120.98;Cebu,宿务,123.89;Davao,达沃,125.61
kh|Asia/Phnom_Penh|Phnom Penh,金边,104.92
mm|Asia/Yangon|Yangon,仰光,96.16
bn|Asia/Brunei|Bandar Seri Begawan,斯里巴加湾市,114.94
jp|Asia/Tokyo|Tokyo,东京,139.69;Osaka,大阪,135.5;Kyoto,京都,135.77;Nagoya,名古屋,136.91;Fukuoka,福冈,130.4;Sapporo,札幌,141.35
kr|Asia/Seoul|Seoul,首尔,126.98;Busan,釜山,129.08;Incheon,仁川,126.71
in|Asia/Kolkata|Mumbai,孟买,72.88;Delhi,德里,77.21;Bengaluru,班加罗尔,77.59;Chennai,金奈,80.27;Hyderabad,海得拉巴,78.49;Kolkata,加尔各答,88.36;Pune,浦那,73.86
lk|Asia/Colombo|Colombo,科伦坡,79.86
bd|Asia/Dhaka|Dhaka,达卡,90.41
pk|Asia/Karachi|Karachi,卡拉奇,67.01;Lahore,拉合尔,74.34
np|Asia/Kathmandu|Kathmandu,加德满都,85.32
ae|Asia/Dubai|Dubai,迪拜,55.27;Abu Dhabi,阿布扎比,54.37
sa|Asia/Riyadh|Riyadh,利雅得,46.72;Jeddah,吉达,39.19
qa|Asia/Qatar|Doha,多哈,51.53
il|Asia/Jerusalem|Tel Aviv,特拉维夫,34.78
tr|Europe/Istanbul|Istanbul,伊斯坦布尔,28.98
au|Australia/Sydney|Sydney,悉尼,151.21;Canberra,堪培拉,149.13
au|Australia/Melbourne|Melbourne,墨尔本,144.96
au|Australia/Brisbane|Brisbane,布里斯班,153.03;Gold Coast,黄金海岸,153.4
au|Australia/Perth|Perth,珀斯,115.86
au|Australia/Adelaide|Adelaide,阿德莱德,138.6
nz|Pacific/Auckland|Auckland,奥克兰,174.76;Wellington,惠灵顿,174.78;Christchurch,基督城,172.64
gb|Europe/London|London,伦敦,-0.13;Manchester,曼彻斯特,-2.24;Birmingham,伯明翰,-1.9;Edinburgh,爱丁堡,-3.19;Glasgow,格拉斯哥,-4.25;Bristol,布里斯托,-2.59;Leeds,利兹,-1.55
ie|Europe/Dublin|Dublin,都柏林,-6.26
fr|Europe/Paris|Paris,巴黎,2.35;Lyon,里昂,4.84;Marseille,马赛,5.37
de|Europe/Berlin|Berlin,柏林,13.4;Munich,慕尼黑,11.58;Frankfurt,法兰克福,8.68;Hamburg,汉堡,9.99
nl|Europe/Amsterdam|Amsterdam,阿姆斯特丹,4.9;Rotterdam,鹿特丹,4.48
be|Europe/Brussels|Brussels,布鲁塞尔,4.35
ch|Europe/Zurich|Zurich,苏黎世,8.54;Geneva,日内瓦,6.14
at|Europe/Vienna|Vienna,维也纳,16.37
it|Europe/Rome|Rome,罗马,12.5;Milan,米兰,9.19
es|Europe/Madrid|Madrid,马德里,-3.7;Barcelona,巴塞罗那,2.17
pt|Europe/Lisbon|Lisbon,里斯本,-9.14
dk|Europe/Copenhagen|Copenhagen,哥本哈根,12.57
se|Europe/Stockholm|Stockholm,斯德哥尔摩,18.07
no|Europe/Oslo|Oslo,奥斯陆,10.75
fi|Europe/Helsinki|Helsinki,赫尔辛基,24.94
pl|Europe/Warsaw|Warsaw,华沙,21.01
cz|Europe/Prague|Prague,布拉格,14.44
gr|Europe/Athens|Athens,雅典,23.73
hu|Europe/Budapest|Budapest,布达佩斯,19.04
ru|Europe/Moscow|Moscow,莫斯科,37.62
ua|Europe/Kyiv|Kyiv,基辅,30.52
us|America/New_York|New York,纽约,-74.01;Boston,波士顿,-71.06;Washington DC,华盛顿,-77.04;Philadelphia,费城,-75.17;Atlanta,亚特兰大,-84.39;Miami,迈阿密,-80.19
us|America/Detroit|Detroit,底特律,-83.05
us|America/Chicago|Chicago,芝加哥,-87.63;Houston,休斯敦,-95.37;Dallas,达拉斯,-96.8;Austin,奥斯汀,-97.74;Minneapolis,明尼阿波利斯,-93.27
us|America/Denver|Denver,丹佛,-104.99;Salt Lake City,盐湖城,-111.89
us|America/Phoenix|Phoenix,菲尼克斯,-112.07
us|America/Los_Angeles|Los Angeles,洛杉矶,-118.24;San Francisco,旧金山,-122.42;San Diego,圣地亚哥（加州）,-117.16;Seattle,西雅图,-122.33;Las Vegas,拉斯维加斯,-115.14;Portland,波特兰,-122.68
us|Pacific/Honolulu|Honolulu,檀香山,-157.86
ca|America/Toronto|Toronto,多伦多,-79.38;Montreal,蒙特利尔,-73.57;Ottawa,渥太华,-75.7
ca|America/Vancouver|Vancouver,温哥华,-123.12
ca|America/Edmonton|Calgary,卡尔加里,-114.07;Edmonton,埃德蒙顿,-113.49
mx|America/Mexico_City|Mexico City,墨西哥城,-99.13
br|America/Sao_Paulo|São Paulo,圣保罗,-46.63;Rio de Janeiro,里约热内卢,-43.17
ar|America/Argentina/Buenos_Aires|Buenos Aires,布宜诺斯艾利斯,-58.38
cl|America/Santiago|Santiago,圣地亚哥（智利）,-70.67
co|America/Bogota|Bogotá,波哥大,-74.07
pe|America/Lima|Lima,利马,-77.04
za|Africa/Johannesburg|Johannesburg,约翰内斯堡,28.05;Cape Town,开普敦,18.42
ng|Africa/Lagos|Lagos,拉各斯,3.38
ke|Africa/Nairobi|Nairobi,内罗毕,36.82
eg|Africa/Cairo|Cairo,开罗,31.24
ma|Africa/Casablanca|Casablanca,卡萨布兰卡,-7.59
gh|Africa/Accra|Accra,阿克拉,-0.19
`

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const CITIES: readonly City[] = DATA.trim().split('\n').flatMap((row) => {
  const [code, zone, list] = row.split('|')
  return list.split(';').map((item) => {
    const [en, zh, lon] = item.split(',')
    const slug = plain(en).replace(/\(.*\)/, '').trim().replace(/[^a-z]+/g, '-')
    return { slug, en, zh, land: LANDS[code][0], landZh: LANDS[code][1], lon: Number(lon), zone }
  })
})

export const findCity = (slug: string) => CITIES.find((c) => c.slug === slug) ?? null

export function searchCities(query: string, limit = 6): City[] {
  const q = plain(query.trim())
  if (!q) return []
  const rank = (c: City) => {
    const en = plain(c.en)
    if (en.startsWith(q) || c.zh.startsWith(q)) return 0
    if (en.includes(` ${q}`) || en.includes(`(${q}`)) return 1
    if (en.includes(q) || c.zh.includes(q)) return 2
    return plain(c.land).startsWith(q) || c.landZh.startsWith(q) ? 3 : 9
  }
  return CITIES.map((c) => ({ c, r: rank(c) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r).slice(0, limit).map((x) => x.c)
}
