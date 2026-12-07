(function(){
  const presets={
    default:{label:'ANILyfe Default',group:'Default',primary:'#334EAC',secondary:'#081F5C',accent:'#7FB0FF',wash:'#F6FCFF',surface:'#FFFFFF'},
    christmas:{label:'Christmas',group:'Christian & Faith Celebrations',primary:'#B42318',secondary:'#0F6B4E',accent:'#F8D38B',wash:'#FFF8F3',surface:'#FFFCF8'},
    christian:{label:'Christian Celebration',group:'Christian & Faith Celebrations',primary:'#7540A8',secondary:'#302056',accent:'#F0C96A',wash:'#FAF6FF',surface:'#FFFCFF'},
    easter:{label:'Easter',group:'Christian & Faith Celebrations',primary:'#7651A6',secondary:'#5A477A',accent:'#F4D774',wash:'#FBF7FF',surface:'#FFFCFF'},
    ramadan:{label:'Ramadan',group:'Muslim & Faith Celebrations',primary:'#135C52',secondary:'#0B3C38',accent:'#D8B45A',wash:'#F2FAF6',surface:'#FBFFFC'},
    eidFitr:{label:'Eid al-Fitr',group:'Muslim & Faith Celebrations',primary:'#087F75',secondary:'#14534C',accent:'#E6BF62',wash:'#F0FBF8',surface:'#FAFFFD'},
    eidAdha:{label:'Eid al-Adha',group:'Muslim & Faith Celebrations',primary:'#34724D',secondary:'#1E4934',accent:'#D6B85D',wash:'#F4FAF3',surface:'#FCFFFB'},
    muslim:{label:'Muslim Celebration',group:'Muslim & Faith Celebrations',primary:'#12645B',secondary:'#173F42',accent:'#E0BD68',wash:'#F1FAF7',surface:'#FBFFFD'},
    newYear:{label:'New Year',group:'Seasonal & Cultural',primary:'#304C9B',secondary:'#182653',accent:'#E5C66C',wash:'#F4F7FF',surface:'#FCFDFF'},
    valentines:{label:'Valentine’s Day',group:'Seasonal & Cultural',primary:'#C0265A',secondary:'#742343',accent:'#F5A4BC',wash:'#FFF4F7',surface:'#FFFCFD'},
    lunarNewYear:{label:'Lunar New Year',group:'Seasonal & Cultural',primary:'#C51F2A',secondary:'#741B24',accent:'#F5C34D',wash:'#FFF6F2',surface:'#FFFCF8'},
    boxingDay:{label:'Boxing Day',group:'Seasonal & Cultural',primary:'#267A9B',secondary:'#16445C',accent:'#D6E8F0',wash:'#F1F9FC',surface:'#FBFEFF'},
    halloween:{label:'Halloween',group:'Seasonal & Cultural',primary:'#A64B16',secondary:'#402450',accent:'#F2A94A',wash:'#FBF6F1',surface:'#FFFCF8'},
    blackFriday:{label:'Black Friday',group:'Seasonal & Cultural',primary:'#252525',secondary:'#111827',accent:'#D8B45A',wash:'#F6F5F2',surface:'#FFFFFF'},
    nigeriaIndependence:{label:'Nigeria Independence Day',group:'Seasonal & Cultural',primary:'#16834A',secondary:'#14532D',accent:'#A8D9B3',wash:'#F2FAF4',surface:'#FBFFFC'},
    womensDay:{label:'International Women’s Day',group:'Awareness & Community',primary:'#8141A3',secondary:'#4C2867',accent:'#E5A8D0',wash:'#FAF4FC',surface:'#FFFCFF'},
    worldHealthDay:{label:'World Health Day',group:'Awareness & Community',primary:'#16827A',secondary:'#15534F',accent:'#A8DED5',wash:'#F0FAF8',surface:'#FBFFFE'},
    earthDay:{label:'Earth Day',group:'Awareness & Community',primary:'#43824A',secondary:'#285339',accent:'#D9AE69',wash:'#F3F9F0',surface:'#FCFFFA'},
    childrensDay:{label:'Children’s Day',group:'Awareness & Community',primary:'#2774B8',secondary:'#24527A',accent:'#F3C95E',wash:'#F2F9FF',surface:'#FCFEFF'},
    mentalHealthDay:{label:'World Mental Health Day',group:'Awareness & Community',primary:'#5B65A8',secondary:'#343D72',accent:'#A8D5C5',wash:'#F4F6FC',surface:'#FCFDFF'},
    community:{label:'Community Celebration',group:'Awareness & Community',primary:'#BC5C38',secondary:'#653A5B',accent:'#E6BF72',wash:'#FFF7F2',surface:'#FFFCFA'}
  };

  function apply(theme){
    const config=theme||{};
    const now=Date.now();
    const start=config.activeFrom?new Date(config.activeFrom).getTime():0;
    const end=config.activeUntil?new Date(config.activeUntil).getTime():Infinity;
    const active=config.enabled===true&&(!start||start<=now)&&end>=now;
    const presetKey=presets[config.preset]?config.preset:'default';
    const preset=presets[presetKey];
    const root=document.documentElement;
    if(!active){
      root.removeAttribute('data-anilyfe-theme');
      ['primary','secondary','accent','wash','surface'].forEach(name=>root.style.removeProperty(`--season-${name}`));
      return;
    }
    root.dataset.anilyfeTheme=presetKey;
    Object.entries(preset).forEach(([name,value])=>{
      if(['primary','secondary','accent','wash','surface'].includes(name))root.style.setProperty(`--season-${name}`,value);
    });
  }
  function refresh(){
    const settings=window.getMarketplaceSettings?.()||window.ANILyfeAPI?.state?.publicSettings||{};
    apply(settings.globalTheme);
  }
  window.ANILyfeTheme={apply,refresh,presets};
  window.addEventListener('anilyfe:api-ready',refresh);
  window.addEventListener('anilyfe:auth-ready',refresh);
  window.setInterval(refresh,30000);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
})();
