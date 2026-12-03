const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const context=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js','products.js'),'utf8'),context);

test('approved products from the API are available on the product detail page',()=>{
  assert.equal(vm.runInContext("isMarketplaceProductAvailable({status:'PUBLISHED'},{status:'APPROVED'})",context),true);
  assert.equal(vm.runInContext("isMarketplaceProductAvailable({approvalStatus:'Approved'},{status:'approved'})",context),true);
});

test('pending products and products from unapproved sellers stay unavailable',()=>{
  assert.equal(vm.runInContext("isMarketplaceProductAvailable({status:'PENDING_APPROVAL'},{status:'APPROVED'})",context),false);
  assert.equal(vm.runInContext("isMarketplaceProductAvailable({status:'PUBLISHED'},{status:'PENDING'})",context),false);
});
