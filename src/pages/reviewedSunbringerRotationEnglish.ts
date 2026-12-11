type EnglishRotation = Readonly<{
  axisSha256: string
  condition: string
  opening: string
  handoff: string
  loop: string
  burst: string
}>

const handoff =
  "Follow Sunbringer's EX Special Attack with a Basic Attack. When prompted to parry a heavy attack, use her Defensive Assist and follow with the active form's Assist Follow-Up."
const ultimates =
  'With enough Decibels, use “Face the Road Ahead, Together.” Once Sunbringer has Wishcore, use “This Wish, Shall Reshape the World.”'
const namedChainBurst = `When filling the Daze gauge prompts a Chain Attack, use Sunbringer's “A Dream for All.” ${ultimates}`
const currentFormBurst = `When filling the Daze gauge prompts a Chain Attack, use the Chain Attack for Sunbringer's active form. ${ultimates}`
const signatureEngines = 'All three use their signature W-Engines at Refinement 1.'
const sunbringerLoop = 'Keep up Basic Attacks and EX Special Attacks with Sunbringer between swaps.'

// The translations apply only to these seven reviewed 3.4 plays and action sequences.
// Sunbringer skill names are from the 3.4.0 (20966653) English release localization.
export const reviewedSunbringerRotationEnglish: Readonly<Partial<Record<string, EnglishRotation>>> =
  {
    'sha256:356a76f576a5ce2068b20826884881c882cc2bdf94ff8662d4870cd4f1f94bc6': {
      axisSha256: 'd9e17b73e5b7e8a3cd466133948b86f802eacbe49b311578179bf228ba563e72',
      condition: `Fixed rotation reference. Sunbringer M0, Ju Fufu M2 with full Potential, and Sunna M1. ${signatureEngines}`,
      opening:
        'Open with one Basic Attack from Ju Fufu. Use a Special Attack with Sunna, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Bring in Ju Fufu for an EX Special Attack to build Daze. When Sunna comes back in, use both stages of her EX Special Attack back to back, then return to Sunbringer. ${sunbringerLoop}`,
      burst: namedChainBurst,
    },
    'sha256:8d53470d82cfa5b8ab1a3b692d8bf16d519d20b66745066729f08d156f2960d2': {
      axisSha256: '19fe77e686d1f26f844e58b764e7f584473eaa7608bc4a61bbee7df7e9538c9c',
      condition: `Fixed rotation reference. Sunbringer M0, Ju Fufu M2 with full Potential, and Astra Yao M1. ${signatureEngines}`,
      opening:
        'Open with one Basic Attack from Ju Fufu. Enter Idyllic Cadenza with Astra Yao’s Special Attack, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Bring in Ju Fufu for an EX Special Attack to build Daze. Use a Special Attack to maintain Astra Yao’s Idyllic Cadenza, then return to Sunbringer. ${sunbringerLoop}`,
      burst: currentFormBurst,
    },
    'sha256:def305d080c42b28a01f643388ff45c7ebbd24ae1953992bce96798ffc2b6fc0': {
      axisSha256: '3b0bf2899d32cbb3051d387d8a9034d515b2b7d95662e4cd17540032c1802d78',
      condition: `Fixed rotation reference. Sunbringer M0, Dialyn M2, and Astra Yao M1. ${signatureEngines}`,
      opening:
        'Open with one Basic Attack from Dialyn. Enter Idyllic Cadenza with Astra Yao’s Special Attack, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Bring in Dialyn for consecutive EX Special Attacks to build Daze. When Astra Yao comes back in, maintain Idyllic Cadenza with a Special Attack. ${sunbringerLoop}`,
      burst: namedChainBurst,
    },
    'sha256:2903c663fa8b2f9014d674c2d82bf456b17e6bb77c33d83d9a87fd82fe6d4939': {
      axisSha256: '4b633f4cf636ac791e67a63b8b5360e1f65e974c3bb5de0cecc80e4c5b17a658',
      condition: `Fixed rotation reference. Sunbringer M0, Norma M1, and Sunna M1. ${signatureEngines}`,
      opening:
        'Open with one Basic Attack from Norma. Use a Special Attack with Sunna, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Bring in Norma for an EX Special Attack to build Daze, then use both stages of Sunna’s EX Special Attack back to back. ${sunbringerLoop}`,
      burst: namedChainBurst,
    },
    'sha256:bb4d86fd76702cc6317d7320abfe1f67742a7939bb3bb51890f41536149fdab3': {
      axisSha256: '0a27c7ec73ff9b838fbe319a98acd46e81cdc2cdb124cb4db703ed10e0d855ba',
      condition: `Fixed rotation reference. Sunbringer M0, Von Lycaon M1 with full Potential, and Robin M0. ${signatureEngines}`,
      opening:
        'Open with Robin’s Ultimate followed by her Special Attack. Use two stages of Von Lycaon’s Basic Attack, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Bring in Von Lycaon for a fully charged EX Special Attack to build Daze. Use Robin’s entry skill and Special Attack as resources allow to maintain her off-field support, then return to Sunbringer. ${sunbringerLoop}`,
      burst: namedChainBurst,
    },
    'sha256:3546d968427f5dcd5205c5688f7a0ebfd49b39e4e92bb20d012dc62570e90d45': {
      axisSha256: '13ae65ced1f4bfbe3408494e367ccbd23e255b25499c0eaddc7631b79606d534',
      condition: `Fixed rotation reference. Sunbringer M0, Sunna M1, and Robin M0. ${signatureEngines}`,
      opening:
        'Open with Robin’s Ultimate followed by her Special Attack. Bring in Sunna for a Special Attack, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Use Robin’s entry skill and Special Attack as resources allow. When Sunna comes back in, use both stages of her EX Special Attack back to back, then return to Sunbringer. ${sunbringerLoop}`,
      burst: currentFormBurst,
    },
    'sha256:4f8f516f8559f43d159dc2a78fe35e0f246c2046f7101e238e581aa7b1d59ee9': {
      axisSha256: 'f5513b2016f83a57fd4efaee2566e2dfb12f3eb3fc376569d39686c1eb86ebe4',
      condition: `Fixed rotation reference. Sunbringer M0, Dialyn M2, and Sunna M1. ${signatureEngines}`,
      opening:
        'Open with one Basic Attack from Dialyn. Use a Special Attack with Sunna, then switch to Sunbringer for an EX Special Attack.',
      handoff,
      loop: `Bring in Dialyn for consecutive EX Special Attacks to build Daze. Bring in Sunna for both stages of her EX Special Attack, then return to Sunbringer. ${sunbringerLoop}`,
      burst: namedChainBurst,
    },
  }
