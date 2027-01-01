const CDRAGON_TFT_VI_URL = 'https://raw.communitydragon.org/latest/cdragon/tft/vi_vn.json';
const CDRAGON_METADATA_URL = 'https://raw.communitydragon.org/latest/content-metadata.json';
const CDRAGON_GAME_BASE = 'https://raw.communitydragon.org/latest/game/';
const DDRAGON_VERSIONS_URL = 'https://ddragon.leagueoflegends.com/api/versions.json';
const DDRAGON_CDN_BASE = 'https://ddragon.leagueoflegends.com/cdn';

const KNOWN_SET_METADATA = {
  19: { setName: 'Prismatic Tour', patchVersion: '19.2' },
};

const STANDARD_COMPONENTS = [
  { key: 'BFSword', shortName: 'Kiếm', stat: '+10% SMCK' },
  { key: 'RecurveBow', shortName: 'Cung', stat: '+10% Tốc đánh' },
  { key: 'NeedlesslyLargeRod', shortName: 'Gậy', stat: '+10 SMPT' },
  { key: 'TearOfTheGoddess', shortName: 'Nước Mắt', stat: '+15 Năng lượng' },
  { key: 'ChainVest', shortName: 'Giáp', stat: '+20 Giáp' },
  { key: 'NegatronCloak', shortName: 'Váy', stat: '+20 Kháng phép' },
  { key: 'GiantsBelt', shortName: 'Đai', stat: '+150 Máu' },
  { key: 'SparringGloves', shortName: 'Găng', stat: '+20% Chí mạng' },
];

// Complete 36 standard completed item recipes for Riot Data Dragon DA_* IDs (Set 19+)
const DDRAGON_COMPLETED_RECIPES = [
  { id: 'DA_Deathblade', recipe: ['BFSword', 'BFSword'], summary: 'Tăng mạnh SMCK và Khuếch đại sát thương.', tags: ['STVL', 'Carry'] },
  { id: 'DA_GiantSlayer', recipe: ['BFSword', 'RecurveBow'], summary: 'Gây thêm sát thương lên mục tiêu nhiều máu (>1750 Máu).', tags: ['STVL', 'Chống Tank'] },
  { id: 'DA_HextechGunblade', recipe: ['BFSword', 'NeedlesslyLargeRod'], summary: 'Hút máu toàn phần và hồi máu cho đồng minh thấp máu nhất.', tags: ['Hồi phục', 'SMPT'] },
  { id: 'DA_SpearOfShojin', recipe: ['BFSword', 'TearOfTheGoddess'], summary: 'Đòn đánh hồi thêm Năng lượng giúp tung chiêu liên tục.', tags: ['Năng lượng', 'Đa dụng'] },
  { id: 'DA_EdgeOfNight', recipe: ['BFSword', 'ChainVest'], summary: 'Ở 60% máu tàng hình thoáng chốc, giải hiệu ứng bất lợi và tăng tốc đánh.', tags: ['Đấu sĩ', 'Sinh tồn'] },
  { id: 'DA_Bloodthirster', recipe: ['BFSword', 'NegatronCloak'], summary: 'Hút máu toàn phần và tạo lá chắn 25% máu tối đa khi dưới 40% máu.', tags: ['Đấu sĩ', 'Hồi phục'] },
  { id: 'DA_SteraksGage', recipe: ['BFSword', 'GiantsBelt'], summary: 'Ở 60% máu nhận lá chắn lớn và tăng mạnh SMCK đến hết giao tranh.', tags: ['Đấu sĩ', 'STVL'] },
  { id: 'DA_InfinityEdge', recipe: ['BFSword', 'SparringGloves'], summary: 'Kỹ năng có thể chí mạng. Tăng mạnh SMCK & Tỉ lệ chí mạng.', tags: ['STVL', 'Chí mạng'] },
  { id: 'DA_RedBuff', recipe: ['RecurveBow', 'RecurveBow'], summary: 'Tăng tốc đánh lớn, gây Thiêu đốt và Vết thương sâu khi tấn công.', tags: ['Tốc đánh', 'Giảm hồi máu'] },
  { id: 'DA_GuinsoosRageblade', recipe: ['RecurveBow', 'NeedlesslyLargeRod'], summary: 'Tăng tốc đánh cộng dồn theo thời gian giao tranh không giới hạn.', tags: ['Tốc đánh', 'Carry'] },
  { id: 'DA_VoidStaff', recipe: ['RecurveBow', 'TearOfTheGoddess'], summary: 'Đòn đánh và kỹ năng giảm 30% Kháng phép mục tiêu, tăng SMPT & Năng lượng.', tags: ['Giảm KP', 'SMPT'] },
  { id: 'DA_TitansResolve', recipe: ['RecurveBow', 'ChainVest'], summary: 'Tích cộng dồn SMCK/SMPT khi đánh hoặc trúng đòn; tối đa tăng Giáp, KP & kháng CC.', tags: ['Đấu sĩ', 'Tank'] },
  { id: 'DA_KrakensFury', recipe: ['RecurveBow', 'NegatronCloak'], summary: 'Mỗi đòn đánh cộng dồn thêm SMCK vĩnh viễn đến hết giao tranh.', tags: ['STVL', 'Tốc đánh'] },
  { id: 'DA_NashorsTooth', recipe: ['RecurveBow', 'GiantsBelt'], summary: 'Sau khi tung chiêu tăng mạnh tốc đánh và SMPT trong 5 giây.', tags: ['SMPT', 'Tốc đánh'] },
  { id: 'DA_LastWhisper', recipe: ['RecurveBow', 'SparringGloves'], summary: 'Sát thương vật lý làm Giảm 30% Giáp mục tiêu trong 3 giây.', tags: ['STVL', 'Xuyên giáp'] },
  { id: 'DA_RabadonsDeathcap', recipe: ['NeedlesslyLargeRod', 'NeedlesslyLargeRod'], summary: 'Tăng lượng SMPT khổng lồ và thêm Khuếch đại sát thương.', tags: ['SMPT', 'Carry'] },
  { id: 'DA_ArchangelsStaff', recipe: ['NeedlesslyLargeRod', 'TearOfTheGoddess'], summary: 'Mỗi 5 giây giao tranh nhận thêm cộng dồn SMPT lớn.', tags: ['SMPT', 'Đánh dài'] },
  { id: 'DA_Crownguard', recipe: ['NeedlesslyLargeRod', 'ChainVest'], summary: 'Đầu giao tranh tạo lá chắn 25% máu tối đa; khi vỡ lá chắn tăng mạnh SMPT.', tags: ['Tank', 'SMPT'] },
  { id: 'DA_IonicSpark', recipe: ['NeedlesslyLargeRod', 'NegatronCloak'], summary: 'Giảm 30% Kháng phép kẻ địch trong 2 ô và giật sét khi chúng tung chiêu.', tags: ['Tank', 'Giảm KP'] },
  { id: 'DA_Morellonomicon', recipe: ['NeedlesslyLargeRod', 'GiantsBelt'], summary: 'Đòn đánh và kỹ năng gây Thiêu đốt và Giảm hồi máu 33% trong 10 giây.', tags: ['SMPT', 'Giảm hồi máu'] },
  { id: 'DA_JeweledGauntlet', recipe: ['NeedlesslyLargeRod', 'SparringGloves'], summary: 'Kỹ năng phép có thể chí mạng. Tăng SMPT & Tỉ lệ chí mạng.', tags: ['SMPT', 'Chí mạng'] },
  { id: 'DA_BlueBuff', recipe: ['TearOfTheGoddess', 'TearOfTheGoddess'], summary: 'Hồi năng lượng nhanh, giảm năng lượng tối đa và tăng sát thương sau khi hạ gục.', tags: ['Năng lượng', 'SMPT'] },
  { id: 'DA_ProtectorsVow', recipe: ['TearOfTheGoddess', 'ChainVest'], summary: 'Ở 40% máu nhận lá chắn lớn cùng Giáp & Kháng phép đến hết trận.', tags: ['Tank', 'Năng lượng'] },
  { id: 'DA_AdaptiveHelm', recipe: ['TearOfTheGoddess', 'NegatronCloak'], summary: 'Hàng trước tăng Giáp/KP & hồi năng lượng; hàng sau tăng SMPT & năng lượng.', tags: ['Đa dụng', 'Năng lượng'] },
  { id: 'DA_SpiritVisage', recipe: ['TearOfTheGoddess', 'GiantsBelt'], summary: 'Hồi máu đã mất liên tục theo giây và tăng Chống chịu cho tướng tuyến trước.', tags: ['Tank', 'Hồi phục'] },
  { id: 'DA_HandOfJustice', recipe: ['TearOfTheGoddess', 'SparringGloves'], summary: 'Tăng SMCK/SMPT và hút máu toàn phần, nhân đôi hiệu ứng theo máu hiện tại.', tags: ['Đấu sĩ', 'Chí mạng'] },
  { id: 'DA_BrambleVest', recipe: ['ChainVest', 'ChainVest'], summary: 'Giảm sát thương đòn đánh, cộng thêm máu tối đa và phản sát thương phép xung quanh.', tags: ['Tank', 'Chống STVL'] },
  { id: 'DA_GargoyleStoneplate', recipe: ['ChainVest', 'NegatronCloak'], summary: 'Càng nhiều kẻ địch nhắm vào càng nhận nhiều Giáp và Kháng phép.', tags: ['Tank', 'Solo Tank'] },
  { id: 'DA_SunfireCape', recipe: ['ChainVest', 'GiantsBelt'], summary: 'Mỗi 2 giây thiêu đốt kẻ địch trong 2 ô và gây Giảm hồi máu 33%.', tags: ['Tank', 'Giảm hồi máu'] },
  { id: 'DA_SteadfastHeart', recipe: ['ChainVest', 'SparringGloves'], summary: 'Giảm sát thương nhận vào, tăng mạnh độ chống chịu khi trên 50% máu.', tags: ['Tank', 'Chống chịu'] },
  { id: 'DA_DragonsClaw', recipe: ['NegatronCloak', 'NegatronCloak'], summary: 'Tăng Kháng phép cao, +9% máu tối đa và hồi máu định kỳ mỗi 2 giây.', tags: ['Tank', 'Chống phép'] },
  { id: 'DA_Evenshroud', recipe: ['NegatronCloak', 'GiantsBelt'], summary: 'Giảm 30% Giáp kẻ địch trong 2 ô; đầu giao tranh nhận thêm Giáp & Kháng phép.', tags: ['Tank', 'Xuyên giáp'] },
  { id: 'DA_Quicksilver', recipe: ['NegatronCloak', 'SparringGloves'], summary: 'Miễn nhiễm khống chế 18 giây đầu và tăng tốc đánh định kỳ.', tags: ['Đấu sĩ', 'Kháng CC'] },
  { id: 'DA_WarmogsArmor', recipe: ['GiantsBelt', 'GiantsBelt'], summary: 'Cộng lượng Máu khổng lồ và tăng % Máu tối đa.', tags: ['Tank', 'Máu'] },
  { id: 'DA_StrikersFlail', recipe: ['GiantsBelt', 'SparringGloves'], summary: 'Gây Chí mạng tăng Khuếch đại sát thương cộng dồn cực mạnh.', tags: ['STVL', 'Chí mạng'] },
  { id: 'DA_ThiefsGloves', recipe: ['SparringGloves', 'SparringGloves'], summary: 'Mỗi vòng đấu trang bị ngẫu nhiên 2 món đồ hoàn chỉnh phù hợp.', tags: ['Đa dụng', 'Tướng phụ'] },
];

// Set 19 trait breakpoints & key champion-trait links (fallback while CDragon lags behind Set 19)
const SET19_TRAIT_BREAKPOINTS = {
  DA_KDA19: [3, 5, 7, 10, 13, 15, 21],
  DA_Pentakill19: [3, 5, 7],
  DA_Heartsteel19: [1, 3, 5, 7],
  DA_IonicSpark19: [3, 5, 7, 10],
  DA_TrueDamage19: [3, 5],
  DA_OceanSong19: [2, 4, 6],
  DA_Juggernaut19: [2, 4, 6],
  DA_Bodyguard19: [2, 4, 6],
  DA_Trickshot19: [2, 4, 6],
  DA_Swiftstriker19: [2, 4, 6],
  DA_Renegade19: [2, 4, 6],
  DA_Arcanist19: [2, 4, 6],
  DA_Mosher19: [2, 4, 6],
  DA_Choreographer19: [2, 3, 4],
  DA_EDM19: [2, 3, 4, 5],
  DA_Jazz19: [2, 3, 4],
  DA_Heavenscale19: [2, 4, 6],
  DA_DemonVision19: [2, 4, 6],
  DA_GlitterBomb19: [1, 2, 3],
  DA_Encore19: [2, 3, 4],
  DA_Frontman19: [2, 4],
  DA_Hitmaker19: [2, 4],
  DA_Prodigy19: [2, 4],
  DA_RnB19: [2, 4],
  DA_Virtuosos19: [2, 4],
  DA_Collab19: [1, 2],
};

const SET19_CHAMPION_TRAITS = {
  DA_Lillia19: ['DA_KDA19', 'DA_Bodyguard19'],
  DA_Neeko19: ['DA_KDA19', 'DA_Bodyguard19'],
  DA_Gragas19: ['DA_KDA19', 'DA_Juggernaut19'],
  DA_Evelynn19: ['DA_KDA19', 'DA_Renegade19'],
  DA_Kaisa19: ['DA_KDA19', 'DA_Trickshot19'],
  DA_19_Ahri: ['DA_KDA19', 'DA_Arcanist19'],
  DA_Leona19: ['DA_KDA19', 'DA_Bodyguard19'],
  DA_AkaliKDA19: ['DA_KDA19', 'DA_Renegade19'],
  DA_Gnar19: ['DA_Pentakill19', 'DA_Mosher19'],
  DA_Olaf19: ['DA_Pentakill19', 'DA_Juggernaut19'],
  DA_Karthus19: ['DA_Pentakill19', 'DA_Arcanist19'],
  DA_Viego19: ['DA_Pentakill19', 'DA_Renegade19'],
  DA_Kayle19: ['DA_Pentakill19', 'DA_Swiftstriker19'],
  DA_Yorick19: ['DA_Pentakill19', 'DA_Juggernaut19'],
  DA_Mordekaiser19: ['DA_Pentakill19', 'DA_Choreographer19'],
  DA_Kayn19: ['DA_Heartsteel19', 'DA_Renegade19'],
  DA_Sett19: ['DA_Heartsteel19', 'DA_Juggernaut19'],
  DA_Ezreal19: ['DA_Heartsteel19', 'DA_Trickshot19'],
  DA_KSante19: ['DA_Heartsteel19', 'DA_Bodyguard19'],
  DA_Alune19: ['DA_Heartsteel19', 'DA_Arcanist19'],
  DA_Yone19: ['DA_Heartsteel19', 'DA_Mosher19'],
  DA_Aphelios19: ['DA_Heartsteel19', 'DA_Swiftstriker19'],
  DA_Elise19: ['DA_IonicSpark19', 'DA_Bodyguard19'],
  DA_Yunara19: ['DA_IonicSpark19', 'DA_Swiftstriker19'],
  DA_Annie19: ['DA_IonicSpark19', 'DA_Arcanist19'],
  DA_Lux19: ['DA_IonicSpark19', 'DA_Arcanist19'],
  DA_Briar19: ['DA_IonicSpark19', 'DA_Mosher19'],
  DA_Tibbers19: ['DA_IonicSpark19', 'DA_Juggernaut19'],
  DA_Aurora19: ['DA_IonicSpark19', 'DA_Arcanist19'],
  DA_Jinx19: ['DA_IonicSpark19', 'DA_Trickshot19'],
  DA_Shyvana19: ['DA_IonicSpark19', 'DA_Juggernaut19'],
  DA_Gwen19: ['DA_IonicSpark19', 'DA_Gwen19_UniqueTrait'],
  DA_Kennen19: ['DA_TrueDamage19', 'DA_Bodyguard19'],
  DA_Qiyana19: ['DA_TrueDamage19', 'DA_Renegade19'],
  DA_Ekko19: ['DA_TrueDamage19', 'DA_Bodyguard19'],
  DA_Senna19: ['DA_TrueDamage19', 'DA_Trickshot19'],
  DA_Yasuo19: ['DA_TrueDamage19', 'DA_Mosher19'],
  DA_Akali_TrueDamage19: ['DA_TrueDamage19', 'DA_Akali_TrueDamage19_UniqueTrait'],
  DA_Ashe19: ['DA_OceanSong19', 'DA_Swiftstriker19'],
  DA_Vayne19: ['DA_Trickshot19', 'DA_Swiftstriker19'],
  DA_Draven19: ['DA_Trickshot19', 'DA_Mosher19'],
  DA_Braum19: ['DA_Bodyguard19', 'DA_Juggernaut19'],
  DA_Garen19: ['DA_Garen19_UniqueTrait', 'DA_Bodyguard19'],
  DA_Thresh19: ['DA_Bodyguard19', 'DA_Choreographer19'],
  DA_Zac19: ['DA_EDM19', 'DA_Juggernaut19'],
  DA_Jax19: ['DA_EDM19', 'DA_Mosher19'],
  DA_Sona19: ['DA_Sona19_UniqueTrait'],
  DA_Rakan19: ['DA_Rakan19_UniqueTrait'],
  DA_BaronNashor19: ['DA_BaronNashor19_UniqueTrait'],
};

const SET19_EMBLEMS = [
  { id: 'DA_Emblem_KDA19', traitId: 'DA_KDA19', craftable: true, baseItem: 'Spatula', componentKey: 'NeedlesslyLargeRod', summary: 'Chủ sở hữu nhận tộc K/DA và thưởng chỉ số ô đèn sân khấu.' },
  { id: 'DA_Emblem_Pentakill19', traitId: 'DA_Pentakill19', craftable: true, baseItem: 'Spatula', componentKey: 'ChainVest', summary: 'Chủ sở hữu nhận tộc Pentakill, giảm sát thương nhận vào và tăng sát thương gây ra.' },
  { id: 'DA_Emblem_Heartsteel19', traitId: 'DA_Heartsteel19', craftable: true, baseItem: 'Spatula', componentKey: 'GiantsBelt', summary: 'Chủ sở hữu nhận tộc Heartsteel giúp tích Trái Tim nhanh hơn để nổ hũ.' },
  { id: 'DA_Emblem_TrueDamage19', traitId: 'DA_TrueDamage19', craftable: true, baseItem: 'Spatula', componentKey: 'BFSword', summary: 'Chủ sở hữu nhận tộc True Damage và kích hoạt Hiệu Ứng Hào Nhoáng.' },
  { id: 'DA_Emblem_IonicSpark19', traitId: 'DA_IonicSpark19', craftable: true, baseItem: 'Spatula', componentKey: 'TearOfTheGoddess', summary: 'Chủ sở hữu nhận tộc Ionic Spark, tăng sát thương phép và tốc độ tích điện.' },
  { id: 'DA_Emblem_OceanSong19', traitId: 'DA_OceanSong19', craftable: true, baseItem: 'Spatula', componentKey: 'NegatronCloak', summary: 'Chủ sở hữu nhận tộc Beach Pop, tăng kháng phép và hiệu quả hồi phục.' },
  { id: 'DA_Emblem_Swiftstriker19', traitId: 'DA_Swiftstriker19', craftable: true, baseItem: 'Spatula', componentKey: 'RecurveBow', summary: 'Chủ sở hữu nhận hệ Tốc Kích, tăng mạnh tốc đánh cộng dồn.' },
  { id: 'DA_Emblem_Trickshot19', traitId: 'DA_Trickshot19', craftable: true, baseItem: 'Spatula', componentKey: 'SparringGloves', summary: 'Chủ sở hữu nhận hệ Xạ Thuật Sư, đòn đánh nảy mục tiêu gây thêm sát thương.' },
  { id: 'DA_Emblem_Bodyguard19', traitId: 'DA_Bodyguard19', craftable: true, baseItem: 'FryingPan', componentKey: 'ChainVest', summary: 'Chủ sở hữu nhận hệ Vệ Sĩ, tăng Giáp và tạo lá chắn đầu giao tranh.' },
  { id: 'DA_Emblem_Juggernaut19', traitId: 'DA_Juggernaut19', craftable: true, baseItem: 'FryingPan', componentKey: 'GiantsBelt', summary: 'Chủ sở hữu nhận hệ Dũng Sĩ, nhận Chống Chịu khi máu giảm dần.' },
  { id: 'DA_Emblem_Arcanist19', traitId: 'DA_Arcanist19', craftable: true, baseItem: 'FryingPan', componentKey: 'NeedlesslyLargeRod', summary: 'Chủ sở hữu nhận hệ Pháp Sư, tăng SMPT cho toàn đội.' },
  { id: 'DA_Emblem_Mosher19', traitId: 'DA_Mosher19', craftable: true, baseItem: 'FryingPan', componentKey: 'BFSword', summary: 'Chủ sở hữu nhận hệ Đồ Tể, tăng hút máu toàn phần và tốc đánh.' },
  { id: 'DA_Emblem_Renegade19', traitId: 'DA_Renegade19', craftable: true, baseItem: 'FryingPan', componentKey: 'SparringGloves', summary: 'Chủ sở hữu nhận hệ Ngoại Đạo, tăng sát thương kết liễu tuyến sau.' },
  { id: 'DA_Emblem_Choreographer19', traitId: 'DA_Choreographer19', craftable: false, summary: 'Ấn không ghép (nhận từ Lõi / Sách Chọn Ấn). Kích mốc Biên Đạo cao sớm.' },
  { id: 'DA_Emblem_Prodigy19', traitId: 'DA_Prodigy19', craftable: false, summary: 'Ấn không ghép (nhận từ Lõi / Sách Chọn Ấn). Tăng tốc độ hồi năng lượng cho Phi Thường.' },
  { id: 'DA_Emblem_GlitterBomb19', traitId: 'DA_GlitterBomb19', craftable: false, summary: 'Ấn không ghép (nhận từ Lõi / Sách Chọn Ấn). Kích mốc Hyperpop để buff tốc đánh & năng lượng.' },
];

function buildFallbackEmblems(setNumber, traits, components) {
  if (setNumber !== 19) return [];
  const traitById = new Map(traits.map((t) => [t.id, t]));
  const compBySuffix = new Map();
  for (const c of components) {
    const suffix = c.id.replace(/^(DA_Component_|TFT_Item_)/, '');
    compBySuffix.set(suffix, c);
  }
  const emblems = [];
  for (const def of SET19_EMBLEMS) {
    const trait = traitById.get(def.traitId);
    if (!trait) continue;
    const comp = def.componentKey ? compBySuffix.get(def.componentKey) : undefined;
    if (def.craftable && !comp) continue;
    emblems.push({
      id: def.id,
      name: `Ấn ${trait.name}`,
      traitId: trait.id,
      craftable: def.craftable,
      ...(def.craftable ? { baseItem: def.baseItem, componentId: comp.id } : {}),
      summary: def.summary,
      ...(trait.icon ? { icon: trait.icon } : {}),
    });
  }
  return emblems;
}

function toAssetUrl(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return undefined;
  const normalized = rawPath.toLowerCase().replace(/\.(tex|dds)$/i, '.png');
  return `${CDRAGON_GAME_BASE}${normalized}`;
}

function cleanDescription(rawDesc) {
  if (typeof rawDesc !== 'string') return '';
  return rawDesc
    .replace(/<[^>]+>/g, ' ')
    .replace(/@[^@]+@/g, '')
    .replace(/%i:[^%]+%/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

function inferItemTags(name, summary) {
  const text = `${name} ${summary}`.toLowerCase();
  const tags = [];
  if (text.includes('smck') || text.includes('vật lý')) tags.push('STVL');
  if (text.includes('smpt') || text.includes('phép')) tags.push('SMPT');
  if (text.includes('tốc đánh')) tags.push('Tốc đánh');
  if (text.includes('chí mạng')) tags.push('Chí mạng');
  if (text.includes('giáp') || text.includes('máu') || text.includes('kháng phép')) tags.push('Tank');
  if (text.includes('năng lượng')) tags.push('Năng lượng');
  if (text.includes('hút máu') || text.includes('hồi')) tags.push('Hồi phục');
  return tags.length > 0 ? tags.slice(0, 2) : ['Đa dụng'];
}

/**
 * Extracts the highest active standard Set from CommunityDragon's vi_vn.json.
 */
export function extractActiveSet(rawCdragon, patchVersion) {
  const setDataList = Array.isArray(rawCdragon?.setData) ? rawCdragon.setData : [];

  const standardSets = setDataList
    .filter((entry) => {
      if (!entry || typeof entry.mutator !== 'string') return false;
      if (!/^TFTSet\d+$/i.test(entry.mutator)) return false;
      return Array.isArray(entry.champions) && entry.champions.length >= 20;
    })
    .sort((a, b) => Number(b.number) - Number(a.number));

  const activeSet = standardSets[0];
  if (!activeSet) {
    throw new Error('Could not find an active standard TFT Set in CommunityDragon vi_vn.json');
  }

  const setNumber = Number(activeSet.number);
  const knownMeta = KNOWN_SET_METADATA[setNumber];
  const rawName = activeSet.name?.trim() || '';
  const setName =
    knownMeta?.setName ||
    (!rawName || /^Set\d+$/i.test(rawName) ? `Mùa ${setNumber}` : rawName);

  // 1. Traits (only active set)
  const traits = [];
  const traitNameToId = new Map();
  for (const t of activeSet.traits ?? []) {
    if (!t?.apiName || !t?.name) continue;
    const breakpoints = (t.effects ?? [])
      .map((eff) => Number(eff.minUnits))
      .filter((n) => Number.isInteger(n) && n > 0)
      .sort((a, b) => a - b);
    const uniqueBreakpoints = [...new Set(breakpoints)];
    if (uniqueBreakpoints.length === 0) continue;

    traits.push({
      id: t.apiName,
      name: t.name.trim(),
      breakpoints: uniqueBreakpoints,
      icon: toAssetUrl(t.icon),
    });
    traitNameToId.set(t.name.trim(), t.apiName);
  }

  // 2. Champions (only playable cost 1..5 or 7 units with active traits)
  const champions = [];
  for (const ch of activeSet.champions ?? []) {
    if (!ch?.apiName || !ch?.name) continue;
    const cost = Number(ch.cost);
    if (!Number.isInteger(cost) || cost < 1 || cost > 7 || cost === 6) continue;
    if (!Array.isArray(ch.traits) || ch.traits.length === 0) continue;

    const traitIds = ch.traits
      .map((nameOrId) => traitNameToId.get(nameOrId) ?? nameOrId)
      .filter(Boolean);
    if (traitIds.length === 0) continue;

    champions.push({
      id: ch.apiName,
      name: ch.name.trim(),
      cost,
      traits: traitIds,
      ...(ch.unlockable === true || ch.isUnlockable === true || cost === 7 ? { isUnlockable: true } : {}),
      icon: toAssetUrl(ch.tileIcon || ch.squareIcon || ch.icon),
    });
  }

  // 3. Items (strictly 1 active namespace: 8 standard components + 36 craftable completed items + active-set emblems)
  const allItems = Array.isArray(rawCdragon?.items) ? rawCdragon.items : [];
  const itemsByApiName = new Map();
  for (const item of allItems) {
    if (item?.apiName && !itemsByApiName.has(item.apiName)) {
      itemsByApiName.set(item.apiName, item);
    }
  }

  const usesDaNamespace =
    champions.some((c) => c.id.startsWith('DA_')) ||
    traits.some((t) => t.id.startsWith('DA_'));
  const hasAllDaComponents = STANDARD_COMPONENTS.every((c) =>
    itemsByApiName.has(`DA_Component_${c.key}`),
  );
  const hasAllLegacyComponents = STANDARD_COMPONENTS.every((c) =>
    itemsByApiName.has(`TFT_Item_${c.key}`),
  );

  // Pick a SINGLE active component prefix so legacy TFT_Item_* and Set 19+ DA_Component_* never duplicate (16 -> 8)
  const componentPrefix =
    (usesDaNamespace && hasAllDaComponents) || (!hasAllLegacyComponents && hasAllDaComponents)
      ? 'DA_Component_'
      : 'TFT_Item_';

  const components = [];
  const componentIdSet = new Set();
  for (const meta of STANDARD_COMPONENTS) {
    const apiName = `${componentPrefix}${meta.key}`;
    const item = itemsByApiName.get(apiName);
    if (!item) continue;
    componentIdSet.add(apiName);
    components.push({
      id: apiName,
      name: item.name?.trim() || meta.shortName,
      shortName: meta.shortName,
      stat: meta.stat,
      icon: toAssetUrl(item.icon),
    });
  }

  const curatedSummaryById = new Map(
    DDRAGON_COMPLETED_RECIPES.map((r) => [r.id, { summary: r.summary, tags: r.tags }]),
  );

  const completed = [];
  const seenRecipePair = new Set();
  const traitIdSet = new Set(traits.map((t) => t.id));
  const emblems = [];
  const seenEmblemTraits = new Set();

  for (const item of allItems) {
    if (!item?.apiName || !item?.name) continue;

    // Collect active-set Emblems
    if (item.apiName.includes('Emblem')) {
      const linkedTraitId = (item.associatedTraits ?? []).find((tid) => traitIdSet.has(tid));
      if (linkedTraitId && !seenEmblemTraits.has(linkedTraitId)) {
        seenEmblemTraits.add(linkedTraitId);
        const comp = Array.isArray(item.composition) ? item.composition : [];
        const hasSpatula = comp.some((c) => /Spatula/i.test(c));
        const hasPan = comp.some((c) => /FryingPan|Pan$/i.test(c));
        const baseComp = comp.find((c) => componentIdSet.has(c));
        const craftable = Boolean((hasSpatula || hasPan) && baseComp);
        const cleaned = cleanDescription(item.desc);
        emblems.push({
          id: item.apiName,
          name: item.name.trim(),
          traitId: linkedTraitId,
          craftable,
          ...(craftable
            ? { baseItem: hasPan ? 'FryingPan' : 'Spatula', componentId: baseComp }
            : {}),
          summary: cleaned || `Chủ sở hữu nhận thêm tộc/hệ ${item.name.trim()}.`,
          icon: toAssetUrl(item.icon),
        });
      }
      continue;
    }

    if (!Array.isArray(item.composition) || item.composition.length !== 2) continue;
    const [a, b] = item.composition;
    if (!componentIdSet.has(a) || !componentIdSet.has(b)) continue;
    if (
      item.apiName.includes('Augment') ||
      item.apiName.includes('Radiant') ||
      item.apiName.includes('Artifact')
    ) {
      continue;
    }

    const pairKey = [a, b].sort().join('+');
    if (seenRecipePair.has(pairKey)) continue;
    seenRecipePair.add(pairKey);

    const curated = curatedSummaryById.get(item.apiName);
    const cleanedDesc = cleanDescription(item.desc);
    const summary = curated?.summary || cleanedDesc || `Trang bị hoàn chỉnh từ ${a} + ${b}.`;
    completed.push({
      id: item.apiName,
      name: item.name.trim(),
      recipe: [a, b],
      summary,
      tags: curated?.tags || inferItemTags(item.name, summary),
      icon: toAssetUrl(item.icon),
    });
  }

  const finalEmblems =
    emblems.length > 0 ? emblems : buildFallbackEmblems(setNumber, traits, components);

  return {
    metaVersion: {
      setNumber,
      setName,
      patchVersion: knownMeta?.patchVersion || patchVersion || `${setNumber}.1`,
      updatedAt: new Date().toISOString(),
    },
    champions,
    traits,
    items: { components, completed, emblems: finalEmblems },
  };
}

function detectSetNumberFromDdragonKeys(ids) {
  const counts = new Map();
  for (const id of ids) {
    const m = id.match(/(?:TFT|DA_|[A-Za-z])(\d{2})(?:_|$)/);
    if (!m) continue;
    const n = Number(m[1]);
    if (n >= 10 && n <= 40) {
      counts.set(n, (counts.get(n) ?? 0) + 1);
    }
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : 0;
}

/**
 * Fetches live Vietnamese TFT data from Riot Official Data Dragon.
 * Used automatically whenever Data Dragon is ahead of CommunityDragon (e.g. Set 19 Prismatic Tour).
 */
async function fetchDdragonActiveSet() {
  const versionsRes = await fetch(DDRAGON_VERSIONS_URL, { signal: AbortSignal.timeout(15000) });
  if (!versionsRes.ok) return null;
  const versions = await versionsRes.json();
  const ddVersion = versions[0];
  if (!ddVersion) return null;

  const baseData = `${DDRAGON_CDN_BASE}/${ddVersion}/data/vi_VN`;
  const [champsRes, traitsRes, itemsRes] = await Promise.all([
    fetch(`${baseData}/tft-champion.json`, { signal: AbortSignal.timeout(20000) }),
    fetch(`${baseData}/tft-trait.json`, { signal: AbortSignal.timeout(20000) }),
    fetch(`${baseData}/tft-item.json`, { signal: AbortSignal.timeout(20000) }),
  ]);
  if (!champsRes.ok || !traitsRes.ok || !itemsRes.ok) return null;

  const [champsJson, traitsJson, itemsJson] = await Promise.all([
    champsRes.json(),
    traitsRes.json(),
    itemsRes.json(),
  ]);

  const rawChamps = Object.values(champsJson.data ?? {});
  const rawTraits = Object.values(traitsJson.data ?? {});
  const rawItemsById = new Map(Object.values(itemsJson.data ?? {}).map((i) => [i.id, i]));

  const setNumber = detectSetNumberFromDdragonKeys(rawChamps.map((c) => c.id));
  if (setNumber < 1) return null;

  const knownMeta = KNOWN_SET_METADATA[setNumber];
  const ddShortPatch = String(ddVersion).split('.').slice(0, 2).join('.');

  const traits = rawTraits.map((t) => ({
    id: t.id,
    name: String(t.name).trim(),
    breakpoints:
      SET19_TRAIT_BREAKPOINTS[t.id] ?? (t.id.includes('UniqueTrait') ? [1] : [2, 4, 6]),
    icon: t.image?.full ? `${DDRAGON_CDN_BASE}/${ddVersion}/img/tft-trait/${t.image.full}` : undefined,
  }));

  const validTraitIds = new Set(traits.map((t) => t.id));

  const champions = rawChamps
    .filter((c) => Number.isInteger(c.cost ?? c.tier) && ((c.cost ?? c.tier) <= 5 || (c.cost ?? c.tier) === 7))
    .map((c) => {
      const cost = Number(c.cost ?? c.tier);
      const mappedTraits = (SET19_CHAMPION_TRAITS[c.id] ?? []).filter((tid) => validTraitIds.has(tid));
      const imgFile = c.image?.icon || c.image?.full;
      return {
        id: c.id,
        name: String(c.name).trim(),
        cost,
        traits: mappedTraits,
        ...(cost === 7 ? { isUnlockable: true } : {}),
        icon: imgFile ? `${DDRAGON_CDN_BASE}/${ddVersion}/img/tft-champion/${imgFile}` : undefined,
      };
    })
    .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'vi'));

  const components = [];
  const keyToComponentId = new Map();
  for (const meta of STANDARD_COMPONENTS) {
    const id = `DA_Component_${meta.key}`;
    const ddItem = rawItemsById.get(id);
    if (!ddItem) continue;
    keyToComponentId.set(meta.key, id);
    components.push({
      id,
      name: String(ddItem.name).trim(),
      shortName: meta.shortName,
      stat: meta.stat,
      icon: ddItem.image?.full ? `${DDRAGON_CDN_BASE}/${ddVersion}/img/tft-item/${ddItem.image.full}` : undefined,
    });
  }

  const completed = [];
  for (const def of DDRAGON_COMPLETED_RECIPES) {
    const ddItem = rawItemsById.get(def.id);
    const compA = keyToComponentId.get(def.recipe[0]);
    const compB = keyToComponentId.get(def.recipe[1]);
    if (!ddItem || !compA || !compB) continue;
    completed.push({
      id: def.id,
      name: String(ddItem.name).trim(),
      recipe: [compA, compB],
      summary: def.summary,
      tags: def.tags,
      icon: ddItem.image?.full ? `${DDRAGON_CDN_BASE}/${ddVersion}/img/tft-item/${ddItem.image.full}` : undefined,
    });
  }

  const emblems = buildFallbackEmblems(setNumber, traits, components);

  return {
    metaVersion: {
      setNumber,
      setName: knownMeta?.setName || `Mùa ${setNumber}`,
      patchVersion: knownMeta?.patchVersion || ddShortPatch,
      updatedAt: new Date().toISOString(),
    },
    champions,
    traits,
    items: { components, completed, emblems },
  };
}

/**
 * Fetches the newest active Vietnamese TFT Set from CommunityDragon AND Riot Data Dragon,
 * automatically picking whichever official feed has the higher active Set number.
 */
export async function fetchCommunityDragonActiveSet() {
  let cdragonData = null;
  let ddragonData = null;

  try {
    let patchVersion = '';
    try {
      const metaRes = await fetch(CDRAGON_METADATA_URL, { signal: AbortSignal.timeout(15000) });
      if (metaRes.ok) {
        const metaJson = await metaRes.json();
        const match = String(metaJson?.version ?? '').match(/^(\d+\.\d+)/);
        if (match) patchVersion = match[1];
      }
    } catch {
      // Non-fatal
    }

    const res = await fetch(CDRAGON_TFT_VI_URL, { signal: AbortSignal.timeout(45000) });
    if (res.ok) {
      cdragonData = extractActiveSet(await res.json(), patchVersion);
    }
  } catch (err) {
    console.warn(`[cdragon] CommunityDragon fetch warning: ${err.message}`);
  }

  try {
    ddragonData = await fetchDdragonActiveSet();
  } catch (err) {
    console.warn(`[ddragon] Data Dragon fetch warning: ${err.message}`);
  }

  if (!cdragonData && !ddragonData) {
    throw new Error('Both CommunityDragon and Riot Data Dragon failed to respond.');
  }

  if (ddragonData && (!cdragonData || ddragonData.metaVersion.setNumber > cdragonData.metaVersion.setNumber)) {
    console.log(
      `[update-meta] Data Dragon is ahead of CommunityDragon (Set ${ddragonData.metaVersion.setNumber} vs Set ${cdragonData?.metaVersion.setNumber ?? 'none'}) — using official Riot Data Dragon vi_VN.`,
    );
    return ddragonData;
  }

  return cdragonData;
}
