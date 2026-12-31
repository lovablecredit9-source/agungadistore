import { describe, expect, it } from "vitest";
import { flashEarlyMinutes, membershipTierRank, plusProductCut, purchaseDebitPart, tierLabel } from "../../supabase/functions/_shared/store-membership";
import { parsePlusState } from "@/hooks/useStorePlus";
import { buildTransactionEmail, purchaseCategory } from "../../supabase/functions/_shared/transaction-mail";
import { memberPrice, DEFAULT_PREMIUM_CONFIG } from "@/components/premium/premiumBenefits";
import { formatCompactNumber } from "@/lib/utils";
describe("Membership++ rules", () => {
 it("uses the third store tier, not Gem/Streak memberships", () => { expect(tierLabel("premium")).toBe("Membership"); expect(tierLabel("plus")).toBe("Membership+"); expect(tierLabel("plusplus")).toBe("Membership++"); expect(parsePlusState({info:{tier:"plusplus"}}).tier).toBe("plusplus"); });
 it("allows 120-minute Ultimate early access", () => { expect(flashEarlyMinutes("plusplus",30,60,120)).toBe(120); expect(flashEarlyMinutes("none",30,60,120)).toBe(0); });
 it("caps Ultimate product discounts at Rp25,000", () => { expect(plusProductCut(1000000,{discount_enabled:true,discount_pct:12,discount_max:25000,discount_min_purchase:50000},{isPlus:true,eligible:true,isFlash:false})).toBe(25000); });
 it("applies 12 percent only on enrolled non-Flash products", () => { const c={discount_pct:12,discount_max:25000}; expect(plusProductCut(100000,c,{isPlus:true,eligible:true,isFlash:false})).toBe(12000); expect(plusProductCut(100000,c,{isPlus:true,eligible:false,isFlash:false})).toBe(0); expect(plusProductCut(100000,c,{isPlus:true,eligible:true,isFlash:true})).toBe(0); });
 it("records product purchases as debits without rounding losses", () => { expect([0,1,2].map(i=>purchaseDebitPart(100,3,i))).toEqual([-34,-33,-33]); expect(purchaseDebitPart(88000,1,0)).toBe(-88000); });
 it("ranks Ultimate above Plus and basic support", () => { expect(["premium","none","plusplus","plus"].sort((a,b)=>membershipTierRank(b)-membershipTierRank(a))).toEqual(["plusplus","plus","premium","none"]); });
 it("distinguishes Ultimate purchase and gift email", () => { expect(purchaseCategory({description:"Pembelian Membership++: 30 Hari"}).subject).toContain("Membership++"); expect(purchaseCategory({description:"Gift Membership++ untuk @sari"}).subject).toContain("Gift Membership++"); expect(buildTransactionEmail("membership_gift_received",{product:"Membership++ 30 Hari"})?.subject).toContain("Membership++"); });
});
describe("Basic member price server settings", () => {
 it("uses configured transaction cap and minimum", () => { const c={...DEFAULT_PREMIUM_CONFIG,member_discount_enabled:true,member_discount_pct:5,member_discount_max:7000,member_discount_min_purchase:50000}; expect(memberPrice(1000000,c,true)).toBe(993000); expect(memberPrice(49999,c,true)).toBe(49999); });
});
describe("Number formatting returns text",()=> { it.each([0,9,999,1000,1000000,1000000000])("formats %i as a string",(n)=>expect(typeof formatCompactNumber(n)).toBe("string")); });
