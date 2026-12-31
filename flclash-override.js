// FlClash / Concord 覆写脚本 v3.0
// AI专属(黑名单制,排除CN/HK/MO/TW及AI不支持地区,默认美国>新加坡>日本稳定)
// 国外网站/国外媒体(默认AI专属) / Spotify(默认香港稳定) / 哔哩哔哩 / 出口检测 / 各国稳定组(fallback,60s健康检查)
// 无url-test, 长连接不被周期测速打断; Google统一跟AI分组, YouTube走国外媒体
function main(config) {
  if (!config || typeof config !== "object") {
    return config;
  }

  var KEEP_AIRPORT_GROUPS = false;

  var ENABLE_TUN = false;
  var BLOCK_OVERSEAS_QUIC = true;     // 阻断海外 QUIC (UDP 443)，逼退至 TCP，防 IP 泄露与断流

  var TEST_URL = "https://www.gstatic.com/generate_204";
  var TEST_INTERVAL = 180;
  var TEST_TOLERANCE = 50;
  var TEST_TIMEOUT = 5000;

  var AI_GROUP = {
    name: "🤖 AI 专属",
    icon: "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/ChatGPT.png"
  };
  var WEB_GROUP = {
    name: "🌐 国外网站",
    icon: "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Global.png"
  };

  var MEDIA_GROUP = {
    name: "🎬 国外媒体",
    icon: "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/YouTube.png"
  };
  var SPOTIFY_GROUP = {
    name: "🎧 Spotify",
    icon: "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Spotify.png"
  };
  var BILI_GROUP = {
    name: "📺 哔哩哔哩",
    icon: "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/bilibili.png"
  };

  var IP_CHECK_GROUP = {
    name: "🔍 出口检测",
    icon: "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/Google_Search.png"
  };

  var DEFAULT_MATCH_GROUP = WEB_GROUP.name;

  var INFO_DENY = new RegExp(
    "(" +
      "\\d+(\\.\\d+)?\\s*(k|m|g|t)b?\\s*(\\||/|——|-)\\s*\\d+(\\.\\d+)?\\s*(k|m|g|t)b?" +
      "|(Expire|Traffic\\s*Reset|Reset|到期|剩余|重置|有效|距离下次).*(\\d+|\\bDays\\b|\\bLeft\\b)" +
      "|(套餐到期|长期有效|永久有效|官网|发布页|防失联|维护|故障|群组|Telegram|TG群|频道|客服|Notice|Website|Channel|超时|请更新|订阅|请使用|解锁请|提示|通知|公告|建议|卡顿|请勿|禁止|工单|售后|教程|网址)" +
      "|([1-9]\\d+)(\\.\\d+)?\\s*[xX倍]" +
    ")",
    "i"
  );

  var REGION_DENY = /(Hong\s*Kong|HongKong|香港|🇭🇰|(?:^|[^A-Za-z])(?:HK|HKG|HKT|HKBN|PCCW)(?:\d|\b)|深港|沪港|京港|广港|珠港|Macao|Macau|澳门|🇲🇴|(?:^|[^A-Za-z])MO\d|China|中国|大陆|回国|内地|🇨🇳|(?:^|[^A-Za-z])CN(?:[013-9]|\b)|北京|上海|广州|深圳|杭州|南京|苏州|成都|重庆|武汉|长沙|西安|天津)/i;

  var TAIWAN_PATTERN = /(Taiwan|台湾|臺灣|臺北|台北|新北|台中|高雄|🇹🇼)/i;
  function isRegionDenied(name) {
    if (typeof name !== "string") return false;
    if (TAIWAN_PATTERN.test(name)) return false;
    return REGION_DENY.test(name);
  }

  var AI_DENY = /(Taiwan|台湾|臺灣|臺北|台北|新北|台中|高雄|🇹🇼|(?:^|[^A-Za-z])(?:TW|TWN)\d|Russia|俄罗斯|莫斯科|🇷🇺|(?:^|[^A-Za-z])(?:RU|RUS)\d|Belarus|白俄罗斯|明斯克|🇧🇾|(?:^|[^A-Za-z])(?:BY|BLR)\d|Iran|伊朗|德黑兰|🇮🇷|(?:^|[^A-Za-z])(?:IR|IRN)\d|North\s*Korea|朝鲜|平壤|🇰🇵|(?:^|[^A-Za-z])(?:KP|PRK)\d|Syria|叙利亚|🇸🇾|(?:^|[^A-Za-z])(?:SY|SYR)\d|Cuba|古巴|🇨🇺|(?:^|[^A-Za-z])(?:CU|CUB)\d|Venezuela|委内瑞拉|🇻🇪|(?:^|[^A-Za-z])(?:VE|VEN)\d|Myanmar|Burma|缅甸|仰光|🇲🇲|(?:^|[^A-Za-z])(?:MM|MMR)\d|Afghanistan|阿富汗|喀布尔|🇦🇫|(?:^|[^A-Za-z])(?:AF|AFG)\d|Yemen|也门|🇾🇪|(?:^|[^A-Za-z])(?:YE|YEM)\d|Kosovo|科索沃|🇽🇰|Taipei|Taichung|Kaohsiung|Moscow|Minsk|Tehran|Pyongyang|Damascus|Havana|Caracas|Yangon|Kabul|Sanaa)/i;

  var COUNTRY_DEFINITIONS = [
    { name: "香港", emoji: "🇭🇰", pattern: /(Hong\s*Kong|HongKong|香港|🇭🇰|(?:^|[^A-Za-z])(?:HK|HKG|HKT|HKBN|PCCW)(?:\d|\b)|深港|沪港|京港|广港|珠港)/i },
    { name: "台湾", emoji: "🇹🇼", pattern: /(Taiwan|台湾|新北|台北|台中|高雄|🇹🇼|(?:^|[^A-Za-z])(?:TW|TWN)(?:\d|\b))/i },
    { name: "日本", emoji: "🇯🇵", pattern: /(Japan|日本|东京|大阪|京都|名古屋|福冈|札幌|横滨|🇯🇵|(?:^|[^A-Za-z])(?:JP|JPN)(?:\d|\b)|Tokyo|Osaka)/i },
    { name: "新加坡", emoji: "🇸🇬", pattern: /(Singapore|新加坡|狮城|🇸🇬|(?:^|[^A-Za-z])(?:SG|SGP)(?:\d|\b))/i },
    { name: "美国", emoji: "🇺🇸", pattern: /(United\s*States|美国|洛杉矶|圣何塞|旧金山|西雅图|纽约|达拉斯|硅谷|芝加哥|波特兰|华盛顿|迈阿密|凤凰城|🇺🇸|(?:^|[^A-Za-z])(?:US|USA)(?:\d|\b))/i },
    { name: "韩国", emoji: "🇰🇷", pattern: /(Korea|韩国|首尔|🇰🇷|(?:^|[^A-Za-z])(?:KR|KOR)(?:\d|\b)|Seoul)/i },
    { name: "英国", emoji: "🇬🇧", pattern: /(Great\s*Britain|United\s*Kingdom|英国|伦敦|🇬🇧|(?:^|[^A-Za-z])UK(?:\d|\b)|\bGB\b)/i },
    { name: "德国", emoji: "🇩🇪", pattern: /(Germany|德国|法兰克福|柏林|🇩🇪|\bDE\b)/i },
    { name: "法国", emoji: "🇫🇷", pattern: /(France|法国|巴黎|🇫🇷|\bFR\b)/i },
    { name: "加拿大", emoji: "🇨🇦", pattern: /(Canada|加拿大|多伦多|温哥华|蒙特利尔|🇨🇦|\bCA\b)/i },
    { name: "澳大利亚", emoji: "🇦🇺", pattern: /(Australia|澳大利亚|澳洲|悉尼|墨尔本|🇦🇺|\bAU\b)/i },
    { name: "荷兰", emoji: "🇳🇱", pattern: /(Netherlands|荷兰|阿姆斯特丹|🇳🇱|\bNL\b)/i },
    { name: "俄罗斯", emoji: "🇷🇺", pattern: /(Russia|俄罗斯|莫斯科|🇷🇺|\bRU\b)/i },
    { name: "土耳其", emoji: "🇹🇷", pattern: /(Turkey|土耳其|伊斯坦布尔|🇹🇷|\bTR\b)/i },
    { name: "印度", emoji: "🇮🇳", pattern: /(India|印度|孟买|新德里|🇮🇳|\bIN\b)/i },
    { name: "菲律宾", emoji: "🇵🇭", pattern: /(Philippines|菲律宾|马尼拉|🇵🇭|\bPH\b)/i },
    { name: "越南", emoji: "🇻🇳", pattern: /(Vietnam|越南|河内|胡志明|🇻🇳|\bVN\b)/i },
    { name: "马来西亚", emoji: "🇲🇾", pattern: /(Malaysia|马来西亚|吉隆坡|大马|🇲🇾|\bMY\b)/i },
    { name: "泰国", emoji: "🇹🇭", pattern: /(Thailand|泰国|曼谷|🇹🇭|\bTH\b)/i },
    { name: "阿联酋", emoji: "🇦🇪", pattern: /(United\s*Arab\s*Emirates|阿联酋|迪拜|阿布扎比|🇦🇪|\bAE\b)/i },
    { name: "沙特阿拉伯", emoji: "🇸🇦", pattern: /(Saudi\s*Arabia|沙特|吉达|利雅得|🇸🇦|\bSA\b)/i },
    { name: "巴西", emoji: "🇧🇷", pattern: /(Brazil|巴西|圣保罗|🇧🇷|\bBR\b)/i },
    { name: "墨西哥", emoji: "🇲🇽", pattern: /(Mexico|墨西哥|🇲🇽|\bMX\b)/i },
    { name: "南非", emoji: "🇿🇦", pattern: /(South\s*Africa|南非|约翰内斯堡|🇿🇦|\bZA\b)/i },
    { name: "智利", emoji: "🇨🇱", pattern: /(Chile|智利|圣地亚哥|🇨🇱|\bCL\b)/i },
    { name: "哥伦比亚", emoji: "🇨🇴", pattern: /(Colombia|哥伦比亚|波哥大|🇨🇴|\bCO\b)/i },
    { name: "西班牙", emoji: "🇪🇸", pattern: /(Spain|西班牙|马德里|巴塞罗那|🇪🇸|\bES\b)/i },
    { name: "瑞士", emoji: "🇨🇭", pattern: /(Switzerland|瑞士|苏黎世|日内瓦|🇨🇭|\bCH\b)/i },
    { name: "以色列", emoji: "🇮🇱", pattern: /(Israel|以色列|特拉维夫|耶路撒冷|🇮🇱|\bIL\b)/i },
    { name: "意大利", emoji: "🇮🇹", pattern: /(Italy|意大利|米兰|罗马|🇮🇹|\bIT\b)/i },
    { name: "瑞典", emoji: "🇸🇪", pattern: /(Sweden|瑞典|斯德哥尔摩|🇸🇪|\bSE\b)/i },
    { name: "挪威", emoji: "🇳🇴", pattern: /(Norway|挪威|奥斯陆|🇳🇴|\bNO\b)/i },
    { name: "爱尔兰", emoji: "🇮🇪", pattern: /(Ireland|爱尔兰|都柏林|🇮🇪|\bIE\b)/i },
    { name: "新西兰", emoji: "🇳🇿", pattern: /(New\s*Zealand|新西兰|奥克兰|🇳🇿|\bNZ\b)/i },
    { name: "阿根廷", emoji: "🇦🇷", pattern: /(Argentina|阿根廷|布宜诺斯艾利斯|🇦🇷|\bAR\b)/i }
  ];

  var CORPORATE_DOMAINS = [
    "cndinfo.com", "cndinsight.com", "chinacdc.com", "esteellink.com", "ithome.com"
  ];

  var AI_DOMAINS = [
    "chatgpt.com", "openai.com", "oaistatic.com", "oaiusercontent.com", "sora.com",
    "openai.auth0.com", "auth0.openai.com", "livekit.cloud",
    "claude.ai", "claude.com", "anthropic.com", "claudecdn.com", "claudeusercontent.com",
    "google.com", "googleapis.com", "googleusercontent.com", "gstatic.com",
    "ggpht.com", "gvt1.com", "gvt2.com", "withgoogle.com", "ai.google.dev",
    "antigravity.google", "deepmind.google", "notebooklm.google", "ai.google",
    "974169037036.us-central1.run.app",
    "grok.com", "x.ai",
    "manus.im", "manus.ai", "manuscdn.com", "manus.space",
    "hark.com", "sanity.io",
    "cursor.com", "cursor.sh", "cursorapi.com", "cursor-cdn.com",
    "kiro.dev", "codeium.com", "windsurf.ai", "windsurf.com", "enkryptai.com",
    "copilot.microsoft.com", "githubcopilot.com", "copilot-proxy.githubusercontent.com",
    "openaiapi-site.azureedge.net", "events.statsigapi.net", "featuregates.org",
    "ai.com", "perplexity.ai", "poe.com", "mistral.ai", "meta.ai", "muse.ai", "cohere.com",
    "groq.com", "openrouter.ai", "huggingface.co", "hf.co",
    "workbuddy.ai", "codebuddy.ai", "qoder.com", "trae.ai",
    "kimi.ai", "moonshot.ai", "z.ai", "minimax.io", "hailuoai.video",
    "qwen.ai", "coze.com", "ciciai.com"
  ];

  var CN_DIRECT_DOMAINS = [
    "workbuddy.cn", "codebuddy.cn", "copilot.tencent.com",
    "qoder.com.cn", "qoder.cn", "trae.cn", "trae.com.cn",
    "kimi.com", "moonshot.cn", "bigmodel.cn", "chatglm.cn", "zhipuai.cn",
    "zchat.z.ai", "minimax.cn", "minimaxi.com", "hailuoai.com",
    "qianwen.com", "tongyi.aliyun.com", "deepseek.com",
    "doubao.com", "coze.cn"
  ];

  var MICROSOFT_PROXY_DOMAINS = [
    "login.microsoftonline.com", "microsoftonline.com", "login.live.com", "account.live.com",
    "login.microsoft.com", "account.microsoft.com",
    "msauth.net", "msftauth.net", "msftidentity.com", "msidentity.com",
    "office.com", "office.net", "office365.com", "microsoft365.com", "officeppe.net",
    "onedrive.com", "onedrive.live.com", "1drv.com", "1drv.ms", "storage.live.com",
    "sharepoint.com", "sharepointonline.com", "teams.microsoft.com", "teams.live.com",
    "azure.com", "azure.net", "azureedge.net", "azurefd.net", "azurerms.com",
    "windowsazure.com", "azurewebsites.net", "blob.core.windows.net",
    "xboxlive.com", "xboxab.com", "xboxservices.com", "gamepass.com"
  ];

  var IP_CHECK_DOMAINS = [
    "ipinfo.io", "ip.sb", "ifconfig.me", "icanhazip.com", "ipapi.co",
    "whoer.net", "browserleaks.com", "ping0.cc", "ipleak.net", "dnsleaktest.com", "dnscheck.tools"
  ];

  var BILI_DOMAINS = [
    "bilibili.com", "b23.tv", "bilivideo.com", "hdslb.com", "biliapi.com", "biliapi.net", "biligame.com",
    "acg.tv", "acgvideo.com"
  ];

  var MEDIA_DOMAINS = [
    "youtube.com", "googlevideo.com", "ytimg.com", "youtu.be",
    "netflix.com", "netflix.net", "nflxext.com", "nflximg.com", "nflxvideo.net",
    "disneyplus.com", "disney-plus.net", "dssott.com", "bamgrid.com",
    "hbo.com", "hbogo.com", "hbonow.com", "hbomax.com", "max.com",
    "tiktok.com", "byteoversea.com", "ibytedtos.com",
    "tv.apple.com"
  ];

  var SPOTIFY_DOMAINS = [
    "spotify.com", "scdn.co", "spoti.fi", "pscdn.co", "spotifycdn.com", "spotifycdn.net",
    "audio-ak-spotify-com.akamaized.net", "heads-ak-spotify-com.akamaized.net",
    "tospotify.com", "byspotify.com", "spotifycharts.com", "spotifycodes.com",
    "spotifyforbrands.com", "spotifyjobs.com", "spotifynewsroom.jp", "spotilocal.com"
  ];

  var SPOTIFY_PROCESSES = [
    "Spotify.exe", "Spotify", "com.spotify.music"
  ];

  var CN_PROCESSES = [
    "WeChat.exe", "Weixin.exe", "WeChatAppEx.exe", "WXWork.exe", "QQ.exe", "TIM.exe",
    "DingTalk.exe", "Feishu.exe", "Lark.exe", "WeMeetApp.exe", "wemeetapp.exe",
    "cloudmusic.exe", "QQMusic.exe", "KuGou.exe", "BaiduNetdisk.exe", "aDrive.exe",
    "Thunder.exe", "DownloadSDKServer.exe", "QQLive.exe", "iQIYI.exe", "Youku.exe",
    "AliIM.exe", "AliWorkbench.exe", "WPS.exe", "wps.exe", "SunloginClient.exe", "ToDesk.exe",
    "WeChat", "Weixin", "WeChatHelper", "WeChatAppEx", "WeChatAppEx Helper",
    "WeChatAppEx Helper (Renderer)", "WeChatAppEx Helper (Plugin)", "WeChatAppEx Helper (GPU)", "WeApp", "XPlayer",
    "企业微信", "企业微信 Helper", "企业微信 Helper (Renderer)", "WeWork Helper", "Mini Program", "wwmapp",
    "QQ", "QQ Helper", "QQ Helper (Renderer)",
    "QQEXDOC", "QQEXDOC Helper", "QQEXDOC Helper (Renderer)",
    "QQEXBrowser", "QQEXBrowser Helper", "QQEXBrowser Helper (Renderer)",
    "DingTalk", "DingMeeting", "Tblive",
    "Feishu", "Feishu Helper", "Feishu Helper (Renderer)",
    "Lark", "Lark Helper", "Lark Helper (Renderer)",
    "Lark Helper (Plugin)", "Lark Helper (GPU)", "Lark Helper (Iron)", "AgentInfraService", "McpService",
    "TencentMeeting", "NeteaseMusic", "QQMusic",
    "BaiduNetdisk_mac", "BaiduNetdisk_mac Helper", "BaiduNetdisk_mac Helper (Renderer)", "baiduNetdiskSync",
    "aDrive", "Thunder", "DownloadService", "Downloader", "ToDesk",
    "wpsoffice", "wpscloudsvr", "promecefpluginhost", "promecefpluginhost (Renderer)",
    "com.tencent.mm", "com.tencent.wework", "com.ss.android.lark", "com.alibaba.android.rimet",
    "com.tencent.mobileqq", "com.tencent.wemeet.app", "com.netease.cloudmusic",
    "com.tencent.qqmusic", "com.baidu.netdisk", "com.alicloud.databox", "cn.wps.moffice_eng"
  ];

  function suffix(list, target) {
    var tName = (target && typeof target === "object" && target.name) ? target.name : target;
    return list.map(function(d) { return "DOMAIN-SUFFIX," + d + "," + tName; });
  }

  function dedupe(arr) {
    var seen = new Set();
    return arr.filter(function(item) {
      if (!item || seen.has(item)) return false;
      seen.add(item);
      return true;
    });
  }

  var rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  config.proxies = rawProxies; // 保持原节点全量保留

  var PROTO_MAP = {};
  rawProxies.forEach(function(p) {
    if (p && typeof p.name === "string") PROTO_MAP[p.name] = String(p.type || "").toLowerCase();
  });
  function udpRank(name) {
    var t = PROTO_MAP[name];
    if (!t) return -1;
    if (t === "tuic" || t === "hysteria2" || t === "hysteria") return 0;
    if (t === "http" || t === "socks5") return 9;
    return 1;
  }
  function prioritizeNative(list) {
    if (!Array.isArray(list) || list.length < 2) return list;
    var idx = [];
    for (var i = 0; i < list.length; i++) { if (udpRank(list[i]) >= 0) idx.push(i); }
    if (idx.length < 2) return list;
    var seg = idx.map(function(i) { return list[i]; });
    seg.sort(function(a, b) { return udpRank(a) - udpRank(b); });
    idx.forEach(function(pos, k) { list[pos] = seg[k]; });
    return list;
  }

  var realProxies = rawProxies.filter(function(p) {
    return p && typeof p.name === "string" && p.name.trim() && !INFO_DENY.test(p.name);
  });
  var realNames = realProxies.map(function(p) { return p.name; });

  var providerConfig = (config["proxy-providers"] && typeof config["proxy-providers"] === "object") ? config["proxy-providers"] : {};
  var providerNames = Object.keys(providerConfig).sort();

  var providerDenyFilter = "(?i)(" + REGION_DENY.source + "|" + INFO_DENY.source + ")";
  var providerInfoFilter = "(?i)(" + INFO_DENY.source + ")";

  var globalProviderFields = providerNames.length > 0 ? { use: providerNames, "exclude-filter": providerDenyFilter } : {};
  var mediaProviderFields = providerNames.length > 0 ? { use: providerNames, "exclude-filter": providerInfoFilter } : {};
  var aiProviderFields = providerNames.length > 0 ? { use: providerNames, filter: "(?i)(.*)", "exclude-filter": "(?i)(" + REGION_DENY.source + "|" + AI_DENY.source + "|" + INFO_DENY.source + ")" } : {};

  var cleanProxies = realProxies.filter(function(p) {
    return !isRegionDenied(p.name);
  });
  var cleanNames = cleanProxies.map(function(p) { return p.name; });

  var aiNodes = cleanNames.filter(function(name) { return !AI_DENY.test(name); });

  var safeFallback = cleanNames;
  if (safeFallback.length === 0) {
    safeFallback = providerNames.length > 0 ? [] : ["DIRECT"];
  }
  if (aiNodes.length === 0) aiNodes = safeFallback;
  if (cleanNames.length === 0) cleanNames = safeFallback;

  var countryStableGroups = [];
  var countryGroupLookup = [];
  var matchedNodeNames = new Set();
  var hkStableName = null;
  var twStableName = null;
  var hkNakedNodes = [];
  var twNakedNodes = [];

  COUNTRY_DEFINITIONS.forEach(function(r) {
    var matchedNodes = realNames.filter(function(name) {
      return r.pattern.test(name);
    });
    if (matchedNodes.length > 0) {
      matchedNodes.forEach(function(n) { matchedNodeNames.add(n); });
      var stableGroupName = r.emoji + " " + r.name + "稳定";
      if (r.name === "香港") { hkStableName = stableGroupName; hkNakedNodes = matchedNodes.slice(); }
      if (r.name === "台湾") { twStableName = stableGroupName; twNakedNodes = matchedNodes.slice(); }
      if (matchedNodes.length === 1) {
        countryGroupLookup.push({ pattern: r.pattern, name: matchedNodes[0] });
        if (r.name === "香港") hkStableName = matchedNodes[0];
        if (r.name === "台湾") twStableName = matchedNodes[0];
        return;
      }
      countryGroupLookup.push({ pattern: r.pattern, name: stableGroupName });
      var ordered = matchedNodes.filter(function(n) { return udpRank(n) < 9; })
        .concat(matchedNodes.filter(function(n) { return udpRank(n) >= 9; }))
        .slice(0, 8);
      countryStableGroups.push({
        name: stableGroupName,
        type: "fallback",
        url: TEST_URL,
        interval: 60,
        timeout: TEST_TIMEOUT,
        lazy: !(r.name === "香港" || r.name === "台湾"),
        hidden: true,
        "expected-status": 204,
        proxies: ordered
      });
    }
  });

  var ungroupedNodes = realNames.filter(function(name) {
    return !matchedNodeNames.has(name);
  });
  var cleanUngroupedNodes = ungroupedNodes.filter(function(name) {
    return !isRegionDenied(name);
  });

  var biliProxies = ["DIRECT"];
  if (hkStableName) biliProxies.push(hkStableName);
  if (twStableName) biliProxies.push(twStableName);
  biliProxies = biliProxies.concat(hkNakedNodes).concat(twNakedNodes);

  var countryStableNames = countryStableGroups.map(function(g) { return g.name; });

  var aiStableNames = countryStableNames.filter(function(name) {
    return !isRegionDenied(name) && !AI_DENY.test(name);
  });
  var AI_STABLE_PRIORITY = [/美国/, /新加坡/, /日本/];
  function aiStableRank(name) {
    for (var i = 0; i < AI_STABLE_PRIORITY.length; i++) {
      if (AI_STABLE_PRIORITY[i].test(name)) return i;
    }
    return AI_STABLE_PRIORITY.length;
  }
  aiStableNames.sort(function(a, b) {
    return aiStableRank(a) - aiStableRank(b);
  });

  var webProxies = dedupe([AI_GROUP.name]
    .concat(countryStableNames)
    .concat(ungroupedNodes)
    .concat(["DIRECT"])
    .concat(realNames));

  var mediaLead = hkStableName ? [AI_GROUP.name, hkStableName] : [AI_GROUP.name];
  var mediaProxies = dedupe(mediaLead
    .concat(countryStableNames)
    .concat(ungroupedNodes)
    .concat(["DIRECT"])
    .concat(realNames));

  var spotifyLead = hkStableName ? [hkStableName, AI_GROUP.name] : [AI_GROUP.name];
  var spotifyProxies = dedupe(spotifyLead
    .concat(countryStableNames)
    .concat(ungroupedNodes)
    .concat(["DIRECT"])
    .concat(realNames));

  var coreSelectGroups = [
    Object.assign({
      name: AI_GROUP.name,
      type: "select",
      icon: AI_GROUP.icon,
      proxies: dedupe(aiStableNames.concat(aiNodes))
    }, aiProviderFields),
    Object.assign({
      name: WEB_GROUP.name,
      type: "select",
      icon: WEB_GROUP.icon,
      proxies: webProxies
    }, mediaProviderFields),
    Object.assign({
      name: MEDIA_GROUP.name,
      type: "select",
      icon: MEDIA_GROUP.icon,
      proxies: mediaProxies
    }, mediaProviderFields),
    Object.assign({
      name: SPOTIFY_GROUP.name,
      type: "select",
      icon: SPOTIFY_GROUP.icon,
      proxies: spotifyProxies
    }, mediaProviderFields),
    {
      name: BILI_GROUP.name,
      type: "select",
      icon: BILI_GROUP.icon,
      proxies: biliProxies
    },
    Object.assign({
      name: IP_CHECK_GROUP.name,
      type: "select",
      icon: IP_CHECK_GROUP.icon,
      proxies: dedupe([AI_GROUP.name, WEB_GROUP.name, MEDIA_GROUP.name, SPOTIFY_GROUP.name, "DIRECT"].concat(realNames))
    }, mediaProviderFields)
  ];

  var existingGroups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];

  var baseGroups = coreSelectGroups
    .concat(countryStableGroups);
  var baseGroupSet = new Set(baseGroups);

  if (KEEP_AIRPORT_GROUPS) {
    var baseGroupNames = new Set(baseGroups.map(function(g) { return g.name; }));
    var extraGroups = existingGroups.filter(function(g) {
      return g && typeof g.name === "string" && !baseGroupNames.has(g.name);
    });
    config["proxy-groups"] = baseGroups.concat(extraGroups);
  } else {
    config["proxy-groups"] = baseGroups;
  }

  config["proxy-groups"].forEach(function(g) {
    if (!g || typeof g !== "object") return;
    if (g.type !== "select" && g.type !== "relay") {
      if (!Object.prototype.hasOwnProperty.call(g, "empty-fallback")) {
        g["empty-fallback"] = "REJECT";
      }
    }
    if (g.name === AI_GROUP.name && Array.isArray(g.proxies)) {
      g.proxies = dedupe(g.proxies.map(function(n) { return n === "DIRECT" ? "REJECT" : n; }));
    }
    if (baseGroupSet.has(g) && g.type !== "fallback") {
      prioritizeNative(g.proxies);
    }
  });

  var existingRules = Array.isArray(config.rules) ? config.rules : [];

  var validTargetNames = new Set(
    coreSelectGroups.map(function(g) { return g.name; })
    .concat(countryStableGroups.map(function(g) { return g.name; }))
    .concat(countryStableGroups.map(function(g) { return g.name; }))
    .concat(["DIRECT", "REJECT", "REJECT-DROP", "COMPATIBLE", "PASS"])
  );

  function matchCountryGroup(text) {
    for (var i = 0; i < countryGroupLookup.length; i++) {
      if (countryGroupLookup[i].pattern.test(text)) {
        return countryGroupLookup[i].name;
      }
    }
    return null;
  }

  function resolveMappedTarget(ruleType, ruleDomain, originalTarget) {
    var origTarget = String(originalTarget);
    if (ruleType === "RULE-SET") {
      var countryHit = matchCountryGroup(origTarget);
      if (countryHit) return countryHit;
      if (/(bilibili|b站|哔哩|acg)/i.test(ruleDomain)) return BILI_GROUP.name;
      if (/spotify/i.test(ruleDomain)) return SPOTIFY_GROUP.name;
      if (/(openai|chatgpt|claude|anthropic|gemini|copilot|人工智能)/i.test(ruleDomain)) return AI_GROUP.name;
      if (/(youtube|netflix|disney|hbo|tiktok|steam(?!cn)|media|stream)/i.test(ruleDomain)) return MEDIA_GROUP.name;
      if (/(apple|microsoft)/i.test(ruleDomain)) return WEB_GROUP.name;
      if (/(steamcn|chinamax|direct|private|domestic|lan)/i.test(ruleDomain)) return "DIRECT";
    }
    if (/(bilibili|b站|哔哩|acg)/i.test(origTarget)) return BILI_GROUP.name;
    if (/(国内媒体)/i.test(origTarget)) {
      return /(bili|acg|b23|hdslb)/i.test(ruleDomain) ? BILI_GROUP.name : "DIRECT";
    }
    if (/(微软|microsoft|onedrive)/i.test(origTarget)) {
      return /(azure|sharepoint|onedrive|1drv|office|teams|xbox)/i.test(ruleDomain) ? WEB_GROUP.name : "DIRECT";
    }
    if (/(本地直连|直连|direct|domestic|private|国内|中国)/i.test(origTarget)) return "DIRECT";
    if (/spotify/i.test(origTarget)) return SPOTIFY_GROUP.name;
    if (/(国外媒体|海外媒体|流媒体|港台番剧|媒体|media|stream|netflix|disney|youtube|hbo|tiktok|steam|游戏|game)/i.test(origTarget)) {
      return /spotify/i.test(ruleDomain) ? SPOTIFY_GROUP.name : MEDIA_GROUP.name;
    }
    if (/(openai|chatgpt|claude|anthropic|gemini|copilot|人工智能|ai专线|ai 专线)/i.test(origTarget)) return AI_GROUP.name;
    if (/(reject|广告|拦截|adblock)/i.test(origTarget)) return "REJECT";
    if (/(电报|telegram|节点选择|漏网之鱼|proxy|global)/i.test(origTarget)) return WEB_GROUP.name;
    return matchCountryGroup(origTarget) || WEB_GROUP.name;
  }

  function remapAirportRule(ruleStr) {
    if (typeof ruleStr !== "string") return ruleStr;
    var trimmed = ruleStr.trim();
    if (!trimmed || trimmed.charAt(0) === "#") return "";
    var parts = trimmed.split(",");
    if (parts.length < 2) return trimmed;

    var ruleType = parts[0].trim().toUpperCase();
    if (ruleType === "SUB-RULE") return trimmed;

    var targetIdx = -1;
    var ruleDomain = "";
    if (ruleType === "AND" || ruleType === "OR" || ruleType === "NOT") {
      targetIdx = parts.length - 1;
      ruleDomain = parts.slice(1, targetIdx).join(",").trim();
    } else if (parts.length === 2) {
      targetIdx = 1;
    } else {
      targetIdx = 2;
      ruleDomain = String(parts[1] || "").trim();
    }

    var rawTarget = parts[targetIdx] ? parts[targetIdx].trim() : "";
    var originalTarget = rawTarget.replace(/\s+#.*$/, "").trim();
    if (!originalTarget || validTargetNames.has(originalTarget)) {
      if (rawTarget !== originalTarget && originalTarget) {
        parts[targetIdx] = originalTarget;
        return parts.join(",");
      }
      return trimmed;
    }

    parts[targetIdx] = resolveMappedTarget(ruleType, ruleDomain, originalTarget);
    return parts.join(",");
  }

  var cleanedAirportRules = existingRules.filter(function(r) {
    if (typeof r !== "string") return false;
    var t = r.trim();
    if (!t || t.charAt(0) === "#") return false;
    return !/^\s*MATCH\s*,/i.test(r);
  });

  if (!KEEP_AIRPORT_GROUPS) {
    cleanedAirportRules = cleanedAirportRules.map(remapAirportRule);
    if (config["sub-rules"] && typeof config["sub-rules"] === "object") {
      Object.keys(config["sub-rules"]).forEach(function(sk) {
        if (Array.isArray(config["sub-rules"][sk])) {
          config["sub-rules"][sk] = config["sub-rules"][sk].map(remapAirportRule).filter(Boolean);
        }
      });
    }
  }

  cleanedAirportRules = cleanedAirportRules
    .filter(function(ruleStr) {
      if (typeof ruleStr !== "string" || !ruleStr.trim()) return false;
      var parts = ruleStr.split(",");
      if (parts.length < 3) return true;
      var t = parts[0].trim().toUpperCase();
      var v = parts[1].trim().toUpperCase();
      var tgt = parts[2].trim().toUpperCase();
      return !(t === "GEOIP" && v === "CN" && tgt.indexOf("REJECT") !== 0);
    })
    .map(function(ruleStr) {
      var parts = ruleStr.split(",");
      if (parts.length < 3) return ruleStr;
      var t = parts[0].trim().toUpperCase();
      if (t === "IP-CIDR" || t === "IP-CIDR6" || t === "GEOIP" || t === "RULE-SET") {
        var hasNoResolve = parts.slice(3).some(function(opt) {
          return opt.trim().replace(/\s+#.*$/, "").toLowerCase() === "no-resolve";
        });
        if (!hasNoResolve) {
          return ruleStr.replace(/\s+#.*$/, "").trim() + ",no-resolve";
        }
      }
      return ruleStr;
    });

  var topInjectedRules = [];

  CORPORATE_DOMAINS.concat(CN_DIRECT_DOMAINS).forEach(function(d) {
    topInjectedRules.push("DOMAIN-SUFFIX," + d + ",DIRECT");
  });

  topInjectedRules = topInjectedRules.concat([
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
    "IP-CIDR6,fe80::/10,DIRECT,no-resolve",
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,docker.internal,DIRECT"
  ]);

  CN_PROCESSES.forEach(function(p) {
    topInjectedRules.push("PROCESS-NAME," + p + ",DIRECT");
  });

  var ENABLE_ADBLOCK = true;   // 去广告总开关
  var ENABLE_ANTI_AD = true;   // anti-AD 规则集(10万+条, 可能误杀)
  if (ENABLE_ADBLOCK) {
    // 卡片分组: REJECT=开(拦截) / DIRECT=关(放行), FlClash 里点选切换
    var ADBLOCK_GROUP = "🚫 去广告";
    config["proxy-groups"].unshift({
      name: ADBLOCK_GROUP, type: "select", proxies: ["REJECT", "DIRECT"]
    });
    // 喜马拉雅广告/埋点域名 (anti-AD 2026-12-29 实锤清单, 不含 mobwsa 防首页接口误伤)
    ["ad.ximalaya.com","adse.ximalaya.com","adse.wsa.ximalaya.com","adse.test.ximalaya.com","adbehavior.ximalaya.com","adbs.ximalaya.com","adsebs.ximalaya.com","adsehera.ximalaya.com","adwbs.ximalaya.com","dns.ximalaya.com","linkeye.ximalaya.com","xdcs-collector.ximalaya.com"].forEach(function(d) {
      topInjectedRules.push("DOMAIN-SUFFIX," + d + "," + ADBLOCK_GROUP);
    });
    topInjectedRules.push("DOMAIN-SUFFIX,ximalaya.com,DIRECT");
    // B站商业广告域名 (开屏素材走 hdslb 同域拦不了, 此条试)
    topInjectedRules.push("DOMAIN-SUFFIX,cm.bilibili.com," + ADBLOCK_GROUP);
    // QQ音乐/网易云在进程直连名单里, 广告域名须用 AND 规则插到进程规则之前
    var scoped = [];
    ["com.tencent.qqmusic","QQMusic","QQMusic.exe","com.netease.cloudmusic","NeteaseMusic","cloudmusic.exe"].forEach(function(p) {
      ["gdt.qq.com","e.qq.com","pgdt.gtimg.cn","gdtimg.com","ugdtimg.com","u6.y.qq.com","ad.tencentmusic.com","adcdn.tencentmusic.com","adclick.tencentmusic.com","adexpo.tencentmusic.com","adstats.tencentmusic.com","ssp.tencentmusic.com","v.gtimg.cn","stat6.y.qq.com"].forEach(function(d) {
        scoped.push("AND,((PROCESS-NAME," + p + "),(DOMAIN-SUFFIX," + d + "))," + ADBLOCK_GROUP);
      });
    });
    Array.prototype.unshift.apply(topInjectedRules, scoped);
    topInjectedRules.push("GEOSITE,category-ads-all," + ADBLOCK_GROUP);
    if (ENABLE_ANTI_AD) {
      // anti-AD 误伤放行: AI 统计域名走 AI 组, 推送域名直连 (须在 RULE-SET 之前)
      ["events.statsigapi.net","featuregates.org","gvt2.com"].forEach(function(d) {
        topInjectedRules.push("DOMAIN-SUFFIX," + d + "," + AI_GROUP.name);
      });
      ["jpush.cn","igexin.com","msg.umeng.com"].forEach(function(d) {
        topInjectedRules.push("DOMAIN-SUFFIX," + d + ",DIRECT");
      });
      config["rule-providers"] = Object.assign({}, config["rule-providers"], {
        anti_ad: { type: "http", behavior: "domain", format: "yaml",
          url: "https://anti-ad.net/clash.yaml", path: "./ruleset/anti-ad.yaml", interval: 86400 }
      });
      topInjectedRules.push("RULE-SET,anti_ad," + ADBLOCK_GROUP);
    }
  }

  if (BLOCK_OVERSEAS_QUIC) {
    topInjectedRules.push("AND,((NETWORK,UDP),(DST-PORT,443),(NOT,((GEOSITE,cn))),(NOT,((GEOIP,cn,no-resolve)))),REJECT");
    topInjectedRules.push("AND,((NETWORK,TCP),(DST-PORT,853)),REJECT");
    topInjectedRules.push("AND,((NETWORK,UDP),(DST-PORT,853)),REJECT");
  }

  // Telegram 固定走国外网站: 进程名 + 域名集 + 官方 IP 段, 防机场规则把它映射到 AI 组
  topInjectedRules.push("PROCESS-NAME,org.telegram.messenger," + WEB_GROUP.name);
  topInjectedRules.push("GEOSITE,telegram," + WEB_GROUP.name);
  ["91.105.192.0/23","91.108.4.0/22","91.108.8.0/22","91.108.12.0/22","91.108.16.0/22","91.108.20.0/22","91.108.56.0/22","149.154.160.0/20","185.76.151.0/24","95.161.64.0/20"].forEach(function(cidr) {
    topInjectedRules.push("IP-CIDR," + cidr + "," + WEB_GROUP.name + ",no-resolve");
  });

  topInjectedRules.push("IP-CIDR,1.1.1.1/32," + AI_GROUP.name + ",no-resolve");
  topInjectedRules.push("IP-CIDR,1.0.0.1/32," + AI_GROUP.name + ",no-resolve");
  topInjectedRules.push("IP-CIDR,8.8.8.8/32," + AI_GROUP.name + ",no-resolve");
  topInjectedRules.push("IP-CIDR,8.8.4.4/32," + AI_GROUP.name + ",no-resolve");

  topInjectedRules = topInjectedRules.concat(
    suffix(AI_DOMAINS, AI_GROUP),
    suffix(MICROSOFT_PROXY_DOMAINS, WEB_GROUP),
    [
      "DOMAIN-SUFFIX,push.apple.com,DIRECT",
      "DOMAIN-SUFFIX,testflight.apple.com," + WEB_GROUP.name
    ],
    suffix(BILI_DOMAINS, BILI_GROUP),
    suffix(MEDIA_DOMAINS, MEDIA_GROUP),
    suffix(SPOTIFY_DOMAINS, SPOTIFY_GROUP),
    suffix(IP_CHECK_DOMAINS, IP_CHECK_GROUP)
  );

  SPOTIFY_PROCESSES.forEach(function(p) {
    topInjectedRules.push("PROCESS-NAME," + p + "," + SPOTIFY_GROUP.name);
  });

  var bottomFallbackRules = [
    "GEOSITE,cn,DIRECT",
    "GEOSITE,geolocation-!cn," + DEFAULT_MATCH_GROUP,
    "GEOIP,CN,DIRECT,no-resolve",
    "MATCH," + DEFAULT_MATCH_GROUP
  ];

  var SHADOW_KEY_TYPES = new Set([
    "DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD",
    "IP-CIDR", "IP-CIDR6", "PROCESS-NAME",
    "GEOSITE", "GEOIP", "RULE-SET", "MATCH"
  ]);
  var CASE_INSENSITIVE_KEY_TYPES = new Set([
    "DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD",
    "GEOSITE", "GEOIP", "IP-CIDR", "IP-CIDR6"
  ]);
  function dedupeRules(arr) {
    var seen = new Set();
    var seenSuffixes = new Set();
    return arr.filter(function(raw) {
      if (typeof raw !== "string") return false;
      var item = raw.trim();
      if (!item) return false;
      var parts = item.split(",");
      var rt = parts[0].trim().toUpperCase();
      var key = item;
      if (SHADOW_KEY_TYPES.has(rt)) {
        if (rt === "MATCH") {
          key = "MATCH";
        } else if (parts.length >= 2) {
          var val = parts[1].trim();
          if (CASE_INSENSITIVE_KEY_TYPES.has(rt)) val = val.toLowerCase();
          if (rt === "DOMAIN" && seenSuffixes.has(val)) return false;
          key = rt + "," + val;
          if (rt === "DOMAIN-SUFFIX") seenSuffixes.add(val);
        }
      }
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  config.rules = dedupeRules(
    topInjectedRules
      .concat(cleanedAirportRules)
      .concat(bottomFallbackRules)
  );

  var CN_DOH = ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"];
  var GLOBAL_DOH = ["https://1.1.1.1/dns-query", "https://8.8.8.8/dns-query"];
  var origDns = (config.dns && typeof config.dns === "object") ? config.dns : {};

  var baseFakeIpFilter = [
    "+.lan", "+.local", "+.home.arpa", "localhost.ptlogin2.qq.com",
    "+.msftconnecttest.com", "+.msftncsi.com", "+.ntp.org", "time.*.com",
    "time.asia.apple.com", "time.euro.apple.com",
    "+.stun.*.*", "+.stun.*.*.*", "+.stun.*.*.*.*",
    "+.docker.internal", "+.push.apple.com"
  ];
  var corpFakeIpFilter = CORPORATE_DOMAINS.map(function(d) { return "+." + d; });

  var nsPolicy = {
    "geosite:cn,private": CN_DOH,
    "localhost.ptlogin2.qq.com": CN_DOH,
    "+.msftconnecttest.com": CN_DOH,
    "+.msftncsi.com": CN_DOH,
    "+.ntp.org": CN_DOH,
    "time.*.com": CN_DOH,
    "time.asia.apple.com": CN_DOH,
    "time.euro.apple.com": CN_DOH,
    "+.push.apple.com": CN_DOH
  };
  CORPORATE_DOMAINS.forEach(function(d) {
    nsPolicy["+." + d] = CN_DOH;
  });

  config.dns = {
    enable: true,
    ipv6: false,
    "prefer-h3": false,
    "use-hosts": true,
    "use-system-hosts": false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": dedupe(baseFakeIpFilter.concat(corpFakeIpFilter)),
    "respect-rules": true,
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    "proxy-server-nameserver": ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query", "223.5.5.5", "119.29.29.29"],
    "direct-nameserver": CN_DOH,
    "direct-nameserver-follow-policy": false,
    nameserver: GLOBAL_DOH,
    "nameserver-policy": nsPolicy
  };

  if (origDns.listen) {
    config.dns.listen = origDns.listen;
  }

  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": false,
    sniff: {
      HTTP: { ports: [80, "8080-8880"], "override-destination": true },
      TLS: { ports: [443, 8443] },
      QUIC: { ports: [443, 8443] }
    },
    "skip-domain": [
      "Mijia Cloud",
      "+.push.apple.com",
      "+.wechat.com",
      "+.qpic.cn",
      "+.qq.com"
    ]
  };

  config.ipv6 = false;
  config["allow-lan"] = false;
  config["bind-address"] = "127.0.0.1";
  config["find-process-mode"] = "always";
  config["keep-alive-idle"] = 600;
  config["keep-alive-interval"] = 15;
  config["disable-keep-alive"] = false;
  config["tcp-concurrent"] = true;        // 开启 TCP 多 IP 并发握手，大幅提升首包响应速度
  config["unified-delay"] = true;
  config.profile = Object.assign({}, config.profile || {}, {
    "store-selected": true,
    "store-fake-ip": true
  });

  if (ENABLE_TUN) {
    config.tun = Object.assign({}, config.tun || {}, {
      enable: true,
      stack: "mixed",
      "dns-hijack": ["any:53", "tcp://any:53"],
      "auto-route": true,
      "auto-detect-interface": true,
      "strict-route": false,
      mtu: 1500,
      "udp-timeout": 300
    });
  } else {
    config.tun = Object.assign({}, config.tun || {}, { enable: false });
  }

  return config;
}