const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appSource = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8');
const feedSource = fs.readFileSync(path.join(__dirname, '../js/feed.js'), 'utf8');
const marketplaceSource = fs.readFileSync(path.join(__dirname, '../js/marketplace.js'), 'utf8');

test('homepage renders its footer and social links without runtime errors', () => {
  const context = {
    URL,
    CATS: {},
    catKey: value => value,
    mqState: { cat: 'All', q: '' },
    window: {
      ANILyfeAPI: {
        state: { publicSettings: { marketplaceName: 'ANILyfe', discord: 'https://discord.gg/anilyfe' } },
        getAnnouncements: () => []
      },
      ANILyfeCategories: []
    },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    REGIONS: [{ code: 'NG', flag: '', name: 'Nigeria', symbol: 'NGN' }],
    region: () => ({ code: 'NG' })
  };
  vm.createContext(context);
  vm.runInContext(appSource, context);
  vm.runInContext(feedSource, context);
  vm.runInContext(marketplaceSource, context);

  const homepage = vm.runInContext('viewLanding()', context);
  const marketplace = vm.runInContext('viewMarketplace()', context);
  const contactPage = vm.runInContext('viewContact()', context);
  assert.match(homepage, /ANILyfe/);
  assert.match(homepage, /href="https:\/\/discord\.gg\/anilyfe"/);
  assert.ok(homepage.indexOf('href="https://t.me/anilyfe"') < homepage.indexOf('href="https://chat.whatsapp.com/'));
  assert.match(homepage, /Hours:<\/span> 24\/7/);
  assert.match(homepage, /<footer/);
  assert.match(marketplace, /THE ANIME MARKETPLACE/);
  assert.doesNotMatch(marketplace, /Featured Products|Launching Soon|Approved seller products will appear here/);
  assert.match(marketplace, /href="https:\/\/t\.me\/anilyfe"/);
  assert.match(contactPage, /support@anilyfe\.com/);
  assert.match(contactPage, /0904 197 2501/);
  assert.match(contactPage, /24\/7/);
  assert.match(contactPage, /https:\/\/www\.instagram\.com\/anilyfe_official/);
});
