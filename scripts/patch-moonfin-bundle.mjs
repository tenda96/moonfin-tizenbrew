import fs from "node:fs";

const TIZENBREW_REVISION = 15;

function copyHelperScript(file) {
  const source = file;
  const destination = `app/${file}`;

  if (!fs.existsSync(source)) {
    throw new Error(`${file} not found`);
  }

  fs.copyFileSync(source, destination);
}

function injectHelperScript(html, file) {
  if (html.includes(file)) return html;

  const tag = `\t<script src="./${file}?v=tizenbrew-${TIZENBREW_REVISION}"></script>`;

  if (!html.includes("<head>")) {
    throw new Error("app/index.html does not contain a <head> tag");
  }

  return html.replace("<head>", `<head>\n${tag}`);
}

const javascriptFiles = fs
  .readdirSync("app", { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
  .map((entry) => `app/${entry.name}`)
  .sort();

function patchMatches(source, patch) {
  const hasOriginal = patch.originalPattern
    ? patch.originalPattern.test(source)
    : typeof patch.original === "string" && source.includes(patch.original);
  const hasPatched = patch.patchedPattern
    ? patch.patchedPattern.test(source)
    : typeof patch.patched === "string" && source.includes(patch.patched);

  return { hasOriginal, hasPatched };
}

function resolvePatchFile(patch) {
  const candidates = [patch.file, ...javascriptFiles.filter((file) => file !== patch.file)];

  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const matches = patchMatches(fs.readFileSync(file, "utf8"), patch);
    if (matches.hasOriginal || matches.hasPatched) return { file, ...matches };
  }

  return null;
}

const tizenbrewTvDecodeProfilePatch =
  'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,{Name:"Moonfin TizenBrew TV Decode",MaxStreamingBitrate:5e7,MaxStaticBitrate:5e7,MaxStaticMusicBitrate:4e7,MusicStreamingTranscodingBitrate:384e3,DirectPlayProfiles:[{Container:"mp4,m4v",Type:"Video",VideoCodec:"h264,hevc,h265",AudioCodec:"aac,mp3,ac3,eac3"},{Container:"webm",Type:"Video",VideoCodec:"vp8,vp9",AudioCodec:"vorbis,opus"},{Container:"mp3,aac,m4a,flac",Type:"Audio"}],TranscodingProfiles:[{Container:"ts",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"hls",MaxAudioChannels:"2",MinSegments:"2",SegmentLength:"5",BreakOnNonKeyFrames:!1},{Container:"mp4",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Static"},{Container:"mp3",Type:"Audio",AudioCodec:"mp3",Context:"Streaming",Protocol:"http"},{Container:"aac",Type:"Audio",AudioCodec:"aac",Context:"Streaming",Protocol:"http"}],CodecProfiles:[],SubtitleProfiles:[{Format:"vtt",Method:"External"},{Format:"srt",Method:"External"},{Format:"ass",Method:"External"},{Format:"ssa",Method:"External"},{Format:"sub",Method:"Encode"},{Format:"smi",Method:"Encode"},{Format:"ttml",Method:"External"},{Format:"pgssub",Method:"External"},{Format:"dvdsub",Method:"External"},{Format:"dvbsub",Method:"External"}],ResponseProfiles:[{Type:"Video",Container:"m4v",MimeType:"video/mp4"}]});return e.n=1,s();case 1:return e.a(2,r.getJellyfinDeviceProfile(n))';

const patches = [
  {
    file: "app/chunk.917.js",
    name: "force HTML5 player in TizenBrew",
    originalPattern:
      /return(\(?"tizen"===\(0,([A-Za-z_$][\w$]*)\.uo\)\(\)\?([A-Za-z_$][\w$]*)\.e\(\d+\)\.then\(\3\.bind\(\3,\d+\)\):(\3\.e\(\d+\)\.then\(\3\.bind\(\3,\d+\)\))\)?)/,
    patched:
      'return"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?$4:$1',
    patchedPattern:
      /return"undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__\?[A-Za-z_$][\w$]*\.e\(\d+\)\.then\([A-Za-z_$][\w$]*\.bind\([A-Za-z_$][\w$]*,\d+\)\):\(?"tizen"===/
  },
  {
    file: "app/main.js",
    name: "use stable TizenBrew playback profile",
    originalPattern:
      /case 0:return ([A-Za-z_$][\w$]*)\.n=1,([A-Za-z_$][\w$]*)\(\);case 1:(?=(?:return \1\.a\(2,[A-Za-z_$][\w$]*\.getJellyfinDeviceProfile\([A-Za-z_$][\w$]*\)\)|return [A-Za-z_$][\w$]*=[A-Za-z_$][\w$]*,\1\.n=\d+,[A-Za-z_$][\w$]*\.getJellyfinDeviceProfile\([A-Za-z_$][\w$]*\)))/,
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return $1.a(2,window.__MOONFIN_TIZENBREW_PROFILE__);return $1.n=1,$2();case 1:',
    patchedPattern:
      /window\.__MOONFIN_TIZENBREW__\)return [A-Za-z_$][\w$]*\.a\(2,(?:window\.__MOONFIN_TIZENBREW_PROFILE__|\{Name:"Moonfin TizenBrew TV Decode")/
  },
  {
    file: "app/main.js",
    name: "use stable TizenBrew playback capabilities",
    originalPattern:
      /case 0:return ([A-Za-z_$][\w$]*)\.n=1,([A-Za-z_$][\w$]*)\(\);case 1:return \1\.a\(2,\(([A-Za-z_$][\w$]*)=([A-Za-z_$][\w$]*)\)\.getDeviceCapabilities\.apply\(\3,([A-Za-z_$][\w$]*)\)\)/,
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return $1.a(2,window.__MOONFIN_TIZENBREW_CAPABILITIES__);return $1.n=1,$2();case 1:return $1.a(2,($3=$4).getDeviceCapabilities.apply($3,$5))',
    patchedPattern:
      /window\.__MOONFIN_TIZENBREW__\)return [A-Za-z_$][\w$]*\.a\(2,(?:window\.__MOONFIN_TIZENBREW_CAPABILITIES__|\{modelName:"Samsung Smart TV")/
  },
  {
    file: "app/main.js",
    name: "route modular video services to HTML5 in TizenBrew",
    optional: true,
    originalPattern:
      /([A-Za-z_$][\w$]*)=function\(([A-Za-z_$][\w$]*)\)\{var ([A-Za-z_$][\w$]*)=([A-Za-z_$][\w$]*)\[\2\];return \3\?\(\3\[\(0,([A-Za-z_$][\w$]*)\.uo\)\(\)\]\|\|\3\.webos\)\(\):Promise\.reject\(new Error\("No platform module named "\.concat\(\2\)\)\)\}/,
    patched:
      '$1=function($2){var $3=$4[$2],__tbPlatform="undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__&&"video"===$2?"webos":(0,$5.uo)();return $3?($3[__tbPlatform]||$3.webos)():Promise.reject(new Error("No platform module named ".concat($2)))}',
    patchedPattern:
      /__tbPlatform="undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__&&"video"===/
  },
  {
    file: "app/main.js",
    name: "use HTML5 device profile services in TizenBrew",
    optional: true,
    original:
      'if("tizen"!==(0,a.uo)()){e.n=3;break}return e.n=2,n.e(433).then(n.bind(n,13433));',
    patched:
      'if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__||"tizen"!==(0,a.uo)()){e.n=3;break}return e.n=2,n.e(433).then(n.bind(n,13433));'
  },
  {
    file: "app/main.js",
    name: "use HTML5 device profile services in TizenBrew on Moonfin 2.8",
    optional: true,
    original:
      'if("tizen"!==(0,a.uo)()){e.n=3;break}return e.n=2,n.e(7861).then(n.bind(n,87861));',
    patched:
      'if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__||"tizen"!==(0,a.uo)()){e.n=3;break}return e.n=2,n.e(7861).then(n.bind(n,87861));'
  },
  {
    file: "app/main.js",
    name: "use TV decode playback profile in TizenBrew",
    optional: true,
    original:
      'case 0:return e.n=1,s();case 1:return e.a(2,r.getJellyfinDeviceProfile(n))',
    patched: tizenbrewTvDecodeProfilePatch
  },
  {
    file: "app/main.js",
    name: "use TV decode playback profile in TizenBrew on Moonfin 2.8",
    optional: true,
    original:
      'case 0:return e.n=1,u();case 1:return e.a(2,r.getJellyfinDeviceProfile(n))',
    patched: tizenbrewTvDecodeProfilePatch
  },
  {
    file: "app/main.js",
    name: "migrate static TizenBrew playback profile from H.264 MP4 to TV Decode",
    optional: true,
    originalPattern:
      /case 0:if\("undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__\)return e\.a\(2,\{Name:"Moonfin TizenBrew H264 MP4".*?:r\.getJellyfinDeviceProfile\(n\)\)/,
    patched: tizenbrewTvDecodeProfilePatch
  },
  {
    file: "app/main.js",
    name: "remove legacy H.264 fallback after TizenBrew TV Decode profile",
    optional: true,
    originalPattern:
      /case 0:if\("undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__\)return e\.a\(2,\{Name:"Moonfin TizenBrew TV Decode".*?:r\.getJellyfinDeviceProfile\(n\)\)/,
    patched: tizenbrewTvDecodeProfilePatch
  },
  {
    file: "app/main.js",
    name: "avoid webOS profile probing during TizenBrew HLS playback",
    optional: true,
    original:
      'case 0:return e.n=1,s();case 1:return e.a(2,"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__&&r.getH264FallbackProfile?r.getH264FallbackProfile(n).then(function(e){return e.Name="Moonfin TizenBrew H264 MP4",e.MaxStreamingBitrate=2e7,e.MaxStaticBitrate=2e7,e.DirectPlayProfiles=[{Container:"mp4,m4v",Type:"Video",VideoCodec:"h264",AudioCodec:"aac,mp3"},{Container:"mp3,aac,m4a",Type:"Audio"}],e.TranscodingProfiles=[{Container:"mp4",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"http",MaxAudioChannels:"2",MinSegments:"1",SegmentLength:"3",BreakOnNonKeyFrames:!1},{Container:"ts",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"hls",MaxAudioChannels:"2",MinSegments:"1",SegmentLength:"3",BreakOnNonKeyFrames:!1},{Container:"mp3",Type:"Audio",AudioCodec:"mp3",Context:"Streaming",Protocol:"http"},{Container:"aac",Type:"Audio",AudioCodec:"aac",Context:"Streaming",Protocol:"http"}],e.ResponseProfiles=[{Type:"Video",Container:"m4v",MimeType:"video/mp4"}],e}):r.getJellyfinDeviceProfile(n))',
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,{Name:"Moonfin TizenBrew TV Decode",MaxStreamingBitrate:5e7,MaxStaticBitrate:5e7,MaxStaticMusicBitrate:4e7,MusicStreamingTranscodingBitrate:384e3,DirectPlayProfiles:[{Container:"mp4,m4v",Type:"Video",VideoCodec:"h264,hevc,h265",AudioCodec:"aac,mp3,ac3,eac3"},{Container:"webm",Type:"Video",VideoCodec:"vp8,vp9",AudioCodec:"vorbis,opus"},{Container:"mp3,aac,m4a,flac",Type:"Audio"}],TranscodingProfiles:[{Container:"ts",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"hls",MaxAudioChannels:"2",MinSegments:"2",SegmentLength:"5",BreakOnNonKeyFrames:!1},{Container:"mp4",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Static"},{Container:"mp3",Type:"Audio",AudioCodec:"mp3",Context:"Streaming",Protocol:"http"},{Container:"aac",Type:"Audio",AudioCodec:"aac",Context:"Streaming",Protocol:"http"}],CodecProfiles:[],SubtitleProfiles:[{Format:"vtt",Method:"External"},{Format:"srt",Method:"External"},{Format:"ass",Method:"External"},{Format:"ssa",Method:"External"},{Format:"sub",Method:"Encode"},{Format:"smi",Method:"Encode"},{Format:"ttml",Method:"External"},{Format:"pgssub",Method:"External"},{Format:"dvdsub",Method:"External"},{Format:"dvbsub",Method:"External"}],ResponseProfiles:[{Type:"Video",Container:"m4v",MimeType:"video/mp4"}]});return e.n=1,s();case 1:return e.a(2,r.getJellyfinDeviceProfile(n))'
  },
  {
    file: "app/main.js",
    name: "migrate static TizenBrew playback profile from MP4 to HLS",
    optional: true,
    original:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,{Name:"Moonfin TizenBrew H264 MP4",MaxStreamingBitrate:5e7,MaxStaticBitrate:5e7,MaxStaticMusicBitrate:4e7,MusicStreamingTranscodingBitrate:384e3,DirectPlayProfiles:[{Container:"mp4,m4v",Type:"Video",VideoCodec:"h264,hevc,h265",AudioCodec:"aac,mp3,ac3,eac3"},{Container:"webm",Type:"Video",VideoCodec:"vp8,vp9",AudioCodec:"vorbis,opus"},{Container:"mp3,aac,m4a,flac",Type:"Audio"}],TranscodingProfiles:[{Container:"mp4",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"http",MaxAudioChannels:"2",MinSegments:"1",SegmentLength:"3",BreakOnNonKeyFrames:!1},{Container:"ts",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"hls",MaxAudioChannels:"2",MinSegments:"1",SegmentLength:"3",BreakOnNonKeyFrames:!1},{Container:"mp3",Type:"Audio",AudioCodec:"mp3",Context:"Streaming",Protocol:"http"},{Container:"aac",Type:"Audio",AudioCodec:"aac",Context:"Streaming",Protocol:"http"}],CodecProfiles:[],SubtitleProfiles:[{Format:"vtt",Method:"External"},{Format:"srt",Method:"External"},{Format:"ass",Method:"External"},{Format:"ssa",Method:"External"},{Format:"sub",Method:"Encode"},{Format:"smi",Method:"Encode"},{Format:"ttml",Method:"External"},{Format:"pgssub",Method:"External"},{Format:"dvdsub",Method:"External"},{Format:"dvbsub",Method:"External"}],ResponseProfiles:[{Type:"Video",Container:"m4v",MimeType:"video/mp4"}]});return e.n=1,s();case 1:return e.a(2,r.getJellyfinDeviceProfile(n))',
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,{Name:"Moonfin TizenBrew TV Decode",MaxStreamingBitrate:5e7,MaxStaticBitrate:5e7,MaxStaticMusicBitrate:4e7,MusicStreamingTranscodingBitrate:384e3,DirectPlayProfiles:[{Container:"mp4,m4v",Type:"Video",VideoCodec:"h264,hevc,h265",AudioCodec:"aac,mp3,ac3,eac3"},{Container:"webm",Type:"Video",VideoCodec:"vp8,vp9",AudioCodec:"vorbis,opus"},{Container:"mp3,aac,m4a,flac",Type:"Audio"}],TranscodingProfiles:[{Container:"ts",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Streaming",Protocol:"hls",MaxAudioChannels:"2",MinSegments:"2",SegmentLength:"5",BreakOnNonKeyFrames:!1},{Container:"mp4",Type:"Video",AudioCodec:"aac",VideoCodec:"h264",Context:"Static"},{Container:"mp3",Type:"Audio",AudioCodec:"mp3",Context:"Streaming",Protocol:"http"},{Container:"aac",Type:"Audio",AudioCodec:"aac",Context:"Streaming",Protocol:"http"}],CodecProfiles:[],SubtitleProfiles:[{Format:"vtt",Method:"External"},{Format:"srt",Method:"External"},{Format:"ass",Method:"External"},{Format:"ssa",Method:"External"},{Format:"sub",Method:"Encode"},{Format:"smi",Method:"Encode"},{Format:"ttml",Method:"External"},{Format:"pgssub",Method:"External"},{Format:"dvdsub",Method:"External"},{Format:"dvbsub",Method:"External"}],ResponseProfiles:[{Type:"Video",Container:"m4v",MimeType:"video/mp4"}]});return e.n=1,s();case 1:return e.a(2,r.getJellyfinDeviceProfile(n))'
  },
  {
    file: "app/main.js",
    name: "avoid webOS capability probing during TizenBrew playback",
    optional: true,
    original:
      'case 0:return e.n=1,s();case 1:return e.a(2,(t=r).getDeviceCapabilities.apply(t,n))',
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,{modelName:"Samsung Smart TV",modelNameAscii:"Samsung Smart TV",serialNumber:"",sdkVersion:"TizenBrew",firmwareVersion:"",webosVersion:5,webosVersionDisplay:"TizenBrew",screenWidth:1920,screenHeight:1080,uhd:!0,uhd8K:!1,oled:!1,hdr10:!0,hdr10Plus:!1,hlg:!0,dolbyVision:!1,dolbyAtmos:!1,dts:{mkv:!1,mp4:!1,ts:!1,avi:!1},dtsBase:{mkv:!1,mp4:!1,ts:!1,avi:!1},ac3:!0,eac3:!0,truehd:!1,dtshd:!1,opus:!0,hevc:!0,av1:!1,vp9:!0,mp4:!0,m4v:!0,ts:!0,mov:!0,avi:!1,webm:!0,mkv:!1,hls:!0,nativeHls:!0,hasNativeHls:!0,nativeHlsFmp4:!1,hlsAc3:!1,hlsByteRange:!0,lunaConfig:{},ddrSize:0});return e.n=1,s();case 1:return e.a(2,(t=r).getDeviceCapabilities.apply(t,n))'
  },
  {
    file: "app/main.js",
    name: "avoid webOS capability probing during TizenBrew playback on Moonfin 2.8",
    optional: true,
    original:
      'case 0:return e.n=1,u();case 1:return e.a(2,(t=r).getDeviceCapabilities.apply(t,n))',
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,{modelName:"Samsung Smart TV",modelNameAscii:"Samsung Smart TV",serialNumber:"",sdkVersion:"TizenBrew",firmwareVersion:"",webosVersion:5,webosVersionDisplay:"TizenBrew",screenWidth:1920,screenHeight:1080,uhd:!0,uhd8K:!1,oled:!1,hdr10:!0,hdr10Plus:!1,hlg:!0,dolbyVision:!1,dolbyAtmos:!1,dts:{mkv:!1,mp4:!1,ts:!1,avi:!1},dtsBase:{mkv:!1,mp4:!1,ts:!1,avi:!1},ac3:!0,eac3:!0,truehd:!1,dtshd:!1,opus:!0,hevc:!0,av1:!1,vp9:!0,mp4:!0,m4v:!0,ts:!0,mov:!0,avi:!1,webm:!0,mkv:!1,hls:!0,nativeHls:!0,hasNativeHls:!0,nativeHlsFmp4:!1,hlsAc3:!1,hlsByteRange:!0,lunaConfig:{},ddrSize:0});return e.n=1,u();case 1:return e.a(2,(t=r).getDeviceCapabilities.apply(t,n))'
  },
  {
    file: "app/main.js",
    name: "guard trailer preview container in TizenBrew",
    optional: true,
    original:
      'g.contains(b)||g.appendChild(b)',
    patched:
      'g&&"function"===typeof g.appendChild&&("function"!==typeof g.contains||!g.contains(b))&&g.appendChild(b)'
  },
  {
    file: "app/main.js",
    name: "disable SyncPlay API calls in TizenBrew",
    optional: true,
    original:
      'case 0:if(i=(0,a.Tt)()){e.n=1;break}throw new Error("No server URL");case 1:return s="".concat(i,"/SyncPlay/").concat(n),',
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,null);if(i=(0,a.Tt)()){e.n=1;break}throw new Error("No server URL");case 1:return s="".concat(i,"/SyncPlay/").concat(n),'
  },
  {
    file: "app/main.js",
    name: "disable SyncPlay API calls in TizenBrew on Moonfin 2.8",
    optional: true,
    original:
      'case 0:if(i=(0,a.Tt)()){e.n=1;break}throw new Error("No server URL");case 1:return u="".concat(i,"/SyncPlay/").concat(n),',
    patched:
      'case 0:if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return e.a(2,null);if(i=(0,a.Tt)()){e.n=1;break}throw new Error("No server URL");case 1:return u="".concat(i,"/SyncPlay/").concat(n),'
  },
  {
    file: "app/main.js",
    name: "use HTML5 video services in TizenBrew",
    optional: true,
    original:
      'if("tizen"!==(0,a.uo)()){e.n=2;break}return e.n=1,n.e(325).then(n.bind(n,88325));',
    patched:
      'if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__||"tizen"!==(0,a.uo)()){e.n=2;break}return e.n=1,n.e(325).then(n.bind(n,88325));'
  },
  {
    file: "app/main.js",
    name: "use HTML5 video services in TizenBrew on Moonfin 2.8",
    optional: true,
    original:
      'if("tizen"!==(0,a.uo)()){e.n=2;break}return e.n=1,n.e(5569).then(n.bind(n,75569));',
    patched:
      'if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__||"tizen"!==(0,a.uo)()){e.n=2;break}return e.n=1,n.e(5569).then(n.bind(n,75569));'
  },
  {
    file: "app/chunk.460.js",
    name: "disable SmartHub updater in TizenBrew",
    original:
      'function k(){if("undefined"!==typeof tizen){',
    patched:
      'function k(){if("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__)return void u.log("[SmartHub] Disabled in TizenBrew");if("undefined"!==typeof tizen){'
  },
  {
    file: "app/chunk.448.js",
    name: "skip shared decoder wait in TizenBrew",
    originalPattern:
      /e\.n=1,\(0,([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\)\(\);case 1:return e\.p=1,(?=[\s\S]{0,800}PlaybackPositionTicks)/,
    patched:
      'e.n=1,("undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?Promise.resolve():(0,$1.$2)());case 1:return e.p=1,',
    patchedPattern:
      /e\.n=1,\("undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__\?Promise\.resolve\(\):\(0,[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*\)\(\)\);case 1:return e\.p=1/
  },
  {
    file: "app/chunk.448.js",
    name: "reset player controls timer on TizenBrew remote input",
    optional: true,
    original:
      "var t=e.key||e.keyCode;if(!$i(e)){if(415===e.keyCode)return",
    patched:
      'var t=e.key||e.keyCode;if(!$i(e)){if(!ot&&("ArrowUp"===t||"ArrowDown"===t||"ArrowLeft"===t||"ArrowRight"===t||13===e.keyCode||37===e.keyCode||38===e.keyCode||39===e.keyCode||40===e.keyCode||415===e.keyCode||19===e.keyCode||10252===e.keyCode||417===e.keyCode||412===e.keyCode||413===e.keyCode))Ui();if(10252===e.keyCode)return e.preventDefault(),e.stopPropagation(),void vn();if(415===e.keyCode)return'
  },
  {
    file: "app/chunk.448.js",
    name: "handle TizenBrew MediaPlayPause in Moonfin 2.7 player",
    optional: true,
    original:
      "var t=e.key||e.keyCode;if(!li(e))if(415!==e.keyCode){",
    patched:
      "var t=e.key||e.keyCode;if(!li(e))if(10252===e.keyCode)return e.preventDefault(),e.stopPropagation(),qn(),_r.current?void(_r.current.paused?_r.current.play():_r.current.pause()):void 0;else if(415!==e.keyCode){"
  },
  {
    file: "app/chunk.448.js",
    name: "handle TizenBrew MediaPlayPause in Moonfin 2.8 player",
    optional: true,
    original:
      "var t=e.key||e.keyCode;if(!ki(e))if(415!==e.keyCode){",
    patched:
      "var t=e.key||e.keyCode;if(!ki(e))if(415!==e.keyCode&&10252!==e.keyCode){"
  },
  {
    file: "app/chunk.448.js",
    name: "handle TizenBrew MediaPlayPause in minified player bundles",
    optional: true,
    originalPattern:
      /var ([A-Za-z_$][\w$]*)=([A-Za-z_$][\w$]*)\.key\|\|\2\.keyCode;if\(([^;]{1,160})\)if\(415!==\2\.keyCode\)\{/,
    patched:
      "var $1=$2.key||$2.keyCode;if($3)if(415!==$2.keyCode&&10252!==$2.keyCode){",
    patchedPattern:
      /10252(?:===|!==)[A-Za-z_$][\w$]*\.keyCode/
  },
  {
    file: "app/chunk.448.js",
    name: "recognize Samsung Back key in HTML5 player",
    optional: true,
    originalPattern:
      /if\("GoBack"===t\|\|"Backspace"===t\|\|461===e\.keyCode\|\|8===e\.keyCode\|\|27===e\.keyCode\)return/,
    patched:
      'if("GoBack"===t||"Back"===t||"BrowserBack"===t||"Backspace"===t||10009===e.keyCode||461===e.keyCode||8===e.keyCode||27===e.keyCode)return',
    patchedPattern:
      /if\("GoBack"===t\|\|"Back"===t\|\|"BrowserBack"===t\|\|"Backspace"===t\|\|10009===e\.keyCode\|\|461===e\.keyCode\|\|8===e\.keyCode\|\|27===e\.keyCode\)return/
  },
  {
    file: "app/chunk.448.js",
    name: "migrate forced TizenBrew transcode request to TV decode preference",
    optional: true,
    original:
      'Xl.uF(v.Id,{startPositionTicks:l,maxBitrate:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?2e7:gt||R.maxBitrate,enableDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!R.preferTranscode,enableDirectStream:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!R.preferTranscode,enableTranscoding:!0,forceDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!vi&&R.forceDirectPlay,mediaSourceId:m,audioStreamIndex:null!=p?p:void 0,subtitleStreamIndex:y,item:v,isLiveTV:vi,stereoUpmixEnabled:R.stereoUpmixEnabled})',
    patched:
      'Xl.uF(v.Id,{startPositionTicks:l,maxBitrate:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?5e7:gt||R.maxBitrate,enableDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!R.preferTranscode,enableDirectStream:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!R.preferTranscode,enableTranscoding:!0,forceDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!vi&&R.forceDirectPlay,mediaSourceId:m,audioStreamIndex:null!=p?p:void 0,subtitleStreamIndex:y,item:v,isLiveTV:vi,stereoUpmixEnabled:R.stereoUpmixEnabled})'
  },
  {
    file: "app/chunk.448.js",
    name: "prefer TV decode with HLS fallback in TizenBrew",
    optional: true,
    original:
      "Xl.uF(v.Id,{startPositionTicks:l,maxBitrate:gt||R.maxBitrate,enableDirectPlay:!R.preferTranscode,enableDirectStream:!R.preferTranscode,forceDirectPlay:!vi&&R.forceDirectPlay,mediaSourceId:m,audioStreamIndex:null!=p?p:void 0,subtitleStreamIndex:y,item:v,isLiveTV:vi,stereoUpmixEnabled:R.stereoUpmixEnabled})",
    patched:
      'Xl.uF(v.Id,{startPositionTicks:l,maxBitrate:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?5e7:gt||R.maxBitrate,enableDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!R.preferTranscode,enableDirectStream:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!R.preferTranscode,enableTranscoding:!0,forceDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!vi&&R.forceDirectPlay,mediaSourceId:m,audioStreamIndex:null!=p?p:void 0,subtitleStreamIndex:y,item:v,isLiveTV:vi,stereoUpmixEnabled:R.stereoUpmixEnabled})'
  },
  {
    file: "app/chunk.448.js",
    name: "prefer TV decode with HLS fallback in Moonfin 2.7 player",
    optional: true,
    original:
      "c={startPositionTicks:u,maxBitrate:ft||R.maxBitrate,enableDirectPlay:!R.preferTranscode,enableDirectStream:!R.preferTranscode,forceDirectPlay:!Jr&&R.forceDirectPlay,mediaSourceId:g,audioStreamIndex:null!=m?m:void 0,subtitleStreamIndex:p,item:f,isLiveTV:Jr,stereoUpmixEnabled:R.stereoUpmixEnabled}",
    patched:
      'c={startPositionTicks:u,maxBitrate:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?5e7:ft||R.maxBitrate,enableDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!R.preferTranscode,enableDirectStream:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!R.preferTranscode,enableTranscoding:!0,forceDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!Jr&&R.forceDirectPlay,mediaSourceId:g,audioStreamIndex:null!=m?m:void 0,subtitleStreamIndex:p,item:f,isLiveTV:Jr,stereoUpmixEnabled:R.stereoUpmixEnabled}'
  },
  {
    file: "app/chunk.448.js",
    name: "prefer TV decode with HLS fallback in Moonfin 2.8 player",
    optional: true,
    original:
      "E={startPositionTicks:k,maxBitrate:At||D.maxBitrate,enableDirectPlay:!T&&!D.preferTranscode,enableDirectStream:!T&&!D.preferTranscode,forceDirectPlay:!un&&!T&&D.forceDirectPlay,mediaSourceId:g,audioStreamIndex:null!=m?m:void 0,subtitleStreamIndex:p,item:f,isLiveTV:un,stereoUpmixEnabled:D.stereoUpmixEnabled}",
    patched:
      'E={startPositionTicks:k,maxBitrate:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?5e7:At||D.maxBitrate,enableDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!T&&!D.preferTranscode,enableDirectStream:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:!T&&!D.preferTranscode,enableTranscoding:!0,forceDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:!un&&!T&&D.forceDirectPlay,mediaSourceId:g,audioStreamIndex:null!=m?m:void 0,subtitleStreamIndex:p,item:f,isLiveTV:un,stereoUpmixEnabled:D.stereoUpmixEnabled}'
  },
  {
    file: "app/chunk.448.js",
    name: "prefer TV decode with HLS fallback in minified player bundles",
    originalPattern:
      /(?<target>[A-Za-z_$][\w$]*)=\{startPositionTicks:(?<start>[^,{}]+),maxBitrate:(?!"undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__)(?<max>[^,{}]+),enableDirectPlay:(?<directPlay>[^,{}]+),enableDirectStream:(?<directStream>[^,{}]+),forceDirectPlay:(?<force>[^,{}]+),mediaSourceId:(?<source>[^,{}]+),audioStreamIndex:(?<audio>[^,{}]+),subtitleStreamIndex:(?<subtitle>[^,{}]+),item:(?<item>[^,{}]+),isLiveTV:(?<live>[^,{}]+),stereoUpmixEnabled:(?<upmix>[^,{}]+)\}/,
    patched:
      '$<target>={startPositionTicks:$<start>,maxBitrate:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?5e7:$<max>,enableDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:$<directPlay>,enableDirectStream:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!0:$<directStream>,enableTranscoding:!0,forceDirectPlay:"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__?!1:$<force>,mediaSourceId:$<source>,audioStreamIndex:$<audio>,subtitleStreamIndex:$<subtitle>,item:$<item>,isLiveTV:$<live>,stereoUpmixEnabled:$<upmix>}',
    patchedPattern:
      /enableDirectPlay:"undefined"!==typeof window&&window\.__MOONFIN_TIZENBREW__\?!0:/
  },
  {
    file: "app/main.js",
    name: "keep TizenBrew transcoding URLs as HLS",
    optional: true,
    original:
      'if(t.TranscodingUrl){var w=t.TranscodingUrl;w=w.replace(/\\?&/g,"?").replace(/&&/g,"&"),a.stereoUpmixEnabled&&(w+=(w.includes("?")?"&":"?")+"upmix=true"),"undefined"!==typeof window&&window.__MOONFIN_TIZENBREW__&&!i&&(w=w.replace(/\\/master\\.m3u8/i,"/stream.mp4").replace(/([?&])TranscodingProtocol=hls/ig,"$1TranscodingProtocol=http").replace(/([?&])SegmentContainer=[^&]*/ig,"$1Container=mp4").replace(/([?&])MinSegments=[^&]*/ig,"$1").replace(/&&/g,"&"));var S=(w=w.replace(/([?&])StartTimeTicks=[^&]*&?/i,"$1").replace(/[?&]$/,"")).startsWith("http")?w:"".concat(s).concat(w);return S.includes("api_key")?S:"".concat(S,"&api_key=").concat(l)}',
    patched:
      'if(t.TranscodingUrl){var w=t.TranscodingUrl;w=w.replace(/\\?&/g,"?").replace(/&&/g,"&"),a.stereoUpmixEnabled&&(w+=(w.includes("?")?"&":"?")+"upmix=true");var S=(w=w.replace(/([?&])StartTimeTicks=[^&]*&?/i,"$1").replace(/[?&]$/,"")).startsWith("http")?w:"".concat(s).concat(w);return S.includes("api_key")?S:"".concat(S,"&api_key=").concat(l)}'
  }
];

let applied = 0;
let unchanged = 0;

const indexFile = "app/index.html";
if (!fs.existsSync(indexFile)) {
  throw new Error(`${indexFile} not found`);
}

for (const helper of ["tizen-adapter.js"]) {
  copyHelperScript(helper);
}

const indexSource = fs.readFileSync(indexFile, "utf8");
const indexWithoutDiagnostics = indexSource.replace(
  /\s*<script src="\.\/tizenbrew-diagnostics\.js(?:\?[^"]*)?"><\/script>/g,
  ""
);
// OTA bundles bypass our compatibility patches; boot the patched local bundle.
const indexPatched = ["tizen-adapter.js"].reduce(
  (html, helper) => injectHelperScript(html, helper),
  indexWithoutDiagnostics
).replace(
  /<script\b[^>]*\bsrc=["'](?:\.\/)?ota-loader\.js["'][^>]*><\/script>/g,
  '<link href="main.css" rel="stylesheet"/><script src="main.js"></script>'
);

if (indexSource === indexPatched) {
  unchanged += 1;
  console.log("already patched: TizenBrew helper scripts");
} else {
  fs.writeFileSync(indexFile, indexPatched);
  applied += 1;
  console.log("patched: TizenBrew helper scripts");
}

for (const patch of patches) {
  const resolved = resolvePatchFile(patch);

  if (!resolved && patch.optional) {
    unchanged += 1;
    console.log(`not needed: ${patch.name}`);
    continue;
  }

  if (!resolved) {
    throw new Error(`${patch.name}: expected bundle file or pattern was not found`);
  }

  const { file, hasOriginal, hasPatched } = resolved;
  const source = fs.readFileSync(file, "utf8");

  if (hasPatched) {
    if (!hasOriginal) {
      unchanged += 1;
      console.log(`already patched: ${patch.name}`);
      continue;
    }
  }

  if (!hasOriginal && patch.optional) {
    unchanged += 1;
    console.log(`not needed: ${patch.name}`);
    continue;
  }

  if (!hasOriginal) {
    throw new Error(`${patch.name}: expected bundle pattern was not found`);
  }

  const patchedSource = patch.originalPattern
    ? source.replace(patch.originalPattern, patch.patched)
    : source.replaceAll(patch.original, patch.patched);
  fs.writeFileSync(file, patchedSource);
  applied += 1;
  console.log(`patched: ${patch.name} (${file})`);
}

const cssFile = "app/main.css";
if (!fs.existsSync(cssFile)) {
  throw new Error(`${cssFile} not found`);
}

const cssFontPattern = /url\((["']?)\/node_modules\/@enact\/sandstone\/fonts\/[^)]*?\.ttf\1\) format\("truetype"\)/g;
const cssFontFile = [
  "app/resources/fonts/ScienceGothic-Regular.ttf",
  "app/resources/fonts/Rajdhani-Regular.ttf"
].find((file) => fs.existsSync(file));
if (!cssFontFile) {
  throw new Error("no bundled local font is available for Sandstone font URLs");
}
const cssFontReplacement = `url(${cssFontFile.slice("app/".length)}) format("truetype")`;
const cssSource = fs.readFileSync(cssFile, "utf8");
const cssPatched = cssSource.replace(cssFontPattern, cssFontReplacement);

if (cssSource === cssPatched) {
  if (cssSource.includes("/node_modules/@enact/sandstone/fonts/")) {
    throw new Error("main.css still contains unresolved absolute Sandstone font URLs");
  }
  unchanged += 1;
  console.log("already patched: local font URLs");
} else {
  fs.writeFileSync(cssFile, cssPatched);
  applied += 1;
  console.log("patched: local font URLs");
}

console.log(`Moonfin bundle patches complete (${applied} applied, ${unchanged} unchanged).`);
