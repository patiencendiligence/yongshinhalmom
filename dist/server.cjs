var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_dns2 = __toESM(require("dns"), 1);

// app.ts
var import_dns = __toESM(require("dns"), 1);
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_axios = __toESM(require("axios"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_genai = require("@google/genai");
var import_supabase_js = require("@supabase/supabase-js");
var import_openai = __toESM(require("openai"), 1);

// src/lib/manseRyeok.ts
var import_lunar_javascript = require("lunar-javascript");
function getTodayPillar() {
  try {
    const kstOffset = 9 * 60 * 60 * 1e3;
    const kstDate = new Date(Date.now() + kstOffset);
    const y = kstDate.getUTCFullYear();
    const m = kstDate.getUTCMonth() + 1;
    const d = kstDate.getUTCDate();
    const h = kstDate.getUTCHours();
    const min = kstDate.getUTCMinutes();
    const solar = import_lunar_javascript.Solar.fromYmdHms(y, m, d, h, min, 0);
    if (!solar) return "";
    const lunarData = solar.getLunar();
    if (!lunarData) return "";
    const ec = lunarData.getEightChar();
    if (!ec) return "";
    const hanjaPillar = ec.getDay();
    const HANJA_TO_KOREAN = {
      "\u7532": "\uAC11",
      "\u4E59": "\uC744",
      "\u4E19": "\uBCD1",
      "\u4E01": "\uC815",
      "\u620A": "\uBB34",
      "\u5DF1": "\uAE30",
      "\u5E9A": "\uACBD",
      "\u8F9B": "\uC2E0",
      "\u58EC": "\uC784",
      "\u7678": "\uACC4",
      "\u5B50": "\uC790",
      "\u4E11": "\uCD95",
      "\u5BC5": "\uC778",
      "\u536F": "\uBB18",
      "\u8FB0": "\uC9C4",
      "\u5DF3": "\uC0AC",
      "\u5348": "\uC624",
      "\u672A": "\uBBF8",
      "\u7533": "\uC2E0",
      "\u9149": "\uC720",
      "\u620C": "\uC220",
      "\u4EA5": "\uD574"
    };
    return hanjaPillar.split("").map((char) => HANJA_TO_KOREAN[char] || char).join("");
  } catch (error) {
    console.error("[getTodayPillar Error]", error);
    return "";
  }
}

// src/data/exampleReports.ts
var EXAMPLE_REPORTS = {
  "rich-ceo": {
    slug: "rich-ceo",
    titleKo: "\uC7AC\uBC8C\uAC00 \uB300\uD45C \uC0AC\uC8FC \uBD84\uC11D \uC608\uC2DC",
    titleEn: "Corporate Tycoon Saju Report Example",
    subtitleKo: "1971\uB144\uC0DD \uB0A8\uC131 \xB7 \u8F9B\u4EA5\uB144 \u7532\u5348\uC6D4 \u7532\u7533\uC77C \u5E9A\u5348\uC2DC",
    subtitleEn: "Born 1971 Male \xB7 Sin-Hae / Gap-O / Gap-Sin / Gyeong-O",
    descriptionKo: "\uC7AC\uBC8C\uAC00 \uB300\uD45C\uC758 \uBA85\uB9AC \uB9CC\uC138\uB825 \uC0AC\uC8FC\uD314\uC790 \uD480\uC774 \uC608\uC2DC \uB9AC\uD3EC\uD2B8\uC785\uB2C8\uB2E4. \uB300\uC6B4, \uC624\uD589 \uADE0\uD615, 2026\uB144 \uC6B4\uC138, \uAC74\uAC15 \uBC0F \uCEE4\uB9AC\uC5B4 \uBC29\uD5A5\uC131\uC744 \uD655\uC778\uD558\uC138\uC694.",
    descriptionEn: "Example Saju report for a corporate tycoon. Explore fortune trends, element balances, career advice, and health guidance.",
    grandmaAdvice: {
      quote: `\uC5D0\uC789. \uC4F8\uB370\uC5C6\uB294 \uAC71\uC815\uC740 \uAC70\uB450\uAC70\uB77C. "\uC790\uB124, \uAC89\uC740 \uBC88\uC9C0\uB974\uB974\uD574\uB3C4 \uC18D\uC740 \uD0C0\uB4E4\uC5B4 \uAC00\uB294\uAD6C\uB098. \uC870\uAE09\uD568 \uC880 \uBC84\uB9AC\uACE0 \uC81C \uADF8\uB987\uC744 \uBA3C\uC800 \uC0B4\uD53C\uAC8C."`,
      color: "\uB0A8\uC0C9",
      item: "\uC791\uC740 \uC218\uCCA9",
      food: "\uB530\uB73B\uD55C \uCC28"
    },
    subjectInfo: {
      birthDate: "1971-06-28 \u{1F31E} \uB0A8\uC131",
      dataPattern: "\u8F9B\u4EA5\uB144 \u7532\u5348\uC6D4 \u7532\u7533\uC77C \u5E9A\u5348\uC2DC"
    },
    chapters: [
      {
        number: "CHAPTER 01",
        title: "\uC804\uCCB4 \uB300\uC6B4",
        content: "\uC2E0\uD574\uB144, \uAC11\uC624\uC6D4, \uAC11\uC2E0\uC77C, \uACBD\uC624\uC2DC\uC5D0 \uD0DC\uC5B4\uB09C \uC790\uB124\uB294 \uAC89\uC73C\uB85C\uB294 \uAC15\uB2E8 \uC788\uC5B4 \uBCF4\uC774\uB098 \uC18D\uC73C\uB85C\uB294 \uB298 \uBB34\uC5B8\uAC00\uC5D0 \uCAD3\uAE30\uB294 \uD615\uAD6D\uC774\uAD6C\uBA3C. \uC2A4\uC2A4\uB85C\uB97C \uC625\uC8C4\uB294 \uC644\uBCBD\uC8FC\uC758\uAC00 \uC790\uB124\uB97C \uBCD1\uB4E4\uAC8C \uD558\uB2C8, \uB54C\uB85C\uB294 \uD750\uB974\uB294 \uBB3C\uCC98\uB7FC \uC720\uC5F0\uD558\uAC8C \uC0AC\uB294 \uBC95\uC744 \uBC30\uC6CC\uC57C \uD560 \uAC8C\uC57C. \uACB0\uB2E8\uB825\uC740 \uC88B\uC73C\uB098 \uC131\uAE09\uD558\uAC8C \uC77C\uC744 \uBC8C\uC5EC\uB193\uACE0 \uB4A4\uCC98\uB9AC\uB97C \uBABB \uD574 \uB059\uB059 \uC553\uB294 \uC77C\uC774 \uC7A6\uC73C\uB2C8 \uC8FC\uC758\uD558\uAC8C. \uC8FC\uBCC0\uC5D0 \uC0AC\uB78C\uC774 \uB9CE\uC544 \uBCF4\uC5EC\uB3C4 \uC815\uC791 \uC18D\uB9C8\uC74C\uC744 \uD130\uB193\uC744 \uACF3\uC774 \uC5C6\uC5B4 \uC678\uB85C\uC6C0\uC744 \uC790\uCD08\uD558\uB294 \uAE30\uC9C8\uC774 \uC788\uAD6C\uBA3C. \uD0C0\uACE0\uB09C \uAE30\uC6B4\uC774 \uB0A0\uCE74\uB85C\uC6B0\uB2C8 \uC2A4\uC2A4\uB85C\uB97C \uB2E4\uB3C5\uC774\uB294 \uBC95\uC744 \uC775\uD788\uC9C0 \uC54A\uC73C\uBA74 \uD3C9\uC0DD \uB9C8\uC74C\uC758 \uC9D0\uC744 \uC9C0\uACE0 \uC0B4 \uD314\uC790\uC57C."
      },
      {
        number: "CHAPTER 02",
        title: "\uC785\uB825 \uC5F0\uB3C4 \uC6B4\uC138",
        content: "2026\uB144\uC740 \uC790\uB124\uC5D0\uAC8C \uBCC0\uD654\uC758 \uBC14\uB78C\uC774 \uAC70\uC138\uAC8C \uBD80\uB294 \uD574\uB85C\uAD6C\uB098. \uC0C8\uB85C\uC6B4 \uC77C\uC744 \uB3C4\uBAA8\uD558\uB824\uB294 \uB9C8\uC74C\uC774 \uAD74\uB69D\uAC19\uACA0\uC9C0\uB9CC, \uC9C0\uAE08\uC740 \uBC8C\uB9AC\uAE30\uBCF4\uB2E4 \uB2E4\uB4EC\uC5B4\uC57C \uD560 \uC2DC\uAE30\uC784\uC744 \uBA85\uC2EC\uD558\uAC8C. \uC131\uAE09\uD55C \uC774\uC9C1\uC774\uB098 \uD22C\uC790\uB294 \uC624\uD788\uB824 \uB3C5\uC774 \uB420 \uC218 \uC788\uC73C\uB2C8, \uD558\uBC18\uAE30\uB85C \uAC08\uC218\uB85D \uC2E0\uC911\uD568\uC744 \uAE30\uD574\uC57C \uD560 \uAC8C\uC57C. \uC8FC\uBCC0\uC758 \uC720\uD639\uC774 \uB9CE\uC73C\uB2C8 \uADC0\uB97C \uB2EB\uACE0 \uC790\uB124\uAC00 \uAC00\uC57C \uD560 \uAE38\uB9CC \uB611\uBC14\uB85C \uBCF4\uAC8C\uB098."
      },
      {
        number: "CHAPTER 03",
        title: "\uC804\uCCB4 \uC624\uD589 \uD574\uC11D",
        content: "\uC790\uB124 \uC0AC\uC8FC\uB294 \uAE08\uACFC \uD654\uC758 \uAE30\uC6B4\uC774 \uC11C\uB85C \uBD80\uB52A\uD788\uBA70 \uD33D\uD33D\uD558\uAC8C \uB9DE\uC11C\uACE0 \uC788\uAD6C\uBA3C. \uBAA9\uC758 \uAE30\uC6B4\uC774 \uC57D\uD574\uC838 \uC788\uC73C\uB2C8 \uC774\uB97C \uBCF4\uC644\uD558\uB294 \uAC83\uC774 \uAE09\uC120\uBB34\uC57C. \uAE08\uC774 \uAC15\uD574 \uACB0\uB2E8\uB825\uC740 \uC788\uC73C\uB098 \uD654\uAC00 \uCE58\uC19F\uC544 \uAC10\uC815 \uC870\uC808\uC774 \uC548 \uB418\uB294 \uAC8C \uBB38\uC81C\uC9C0. \uC218\uC758 \uAE30\uC6B4\uC744 \uAC00\uAE4C\uC774\uD558\uC5EC \uB728\uAC70\uC6B4 \uC5F4\uAE30\uB97C \uC2DD\uD788\uACE0, \uCC28\uBD84\uD558\uAC8C \uB9C8\uC74C\uC744 \uAC00\uB77C\uC549\uD788\uB294 \uC2B5\uAD00\uC744 \uB4E4\uC774\uAC8C. \uC624\uD589\uC774 \uD55C\uCABD\uC73C\uB85C \uCE58\uC6B0\uCE58\uC9C0 \uC54A\uAC8C \uADE0\uD615\uC744 \uC7A1\uC544\uC57C \uBE44\uB85C\uC18C \uC790\uB124\uC758 \uC7AC\uC8FC\uAC00 \uBE5B\uC744 \uBC1C\uD560 \uAC8C\uC57C.",
        link: { label: "\uAE08 \uAE30\uC6B4\uC774 \uAC15\uD55C \uC0AC\uB78C \uD2B9\uC9D5 \uBCF4\uB7EC\uAC00\uAE30 >", url: "/element/metal" }
      },
      {
        number: "CHAPTER 04",
        title: "\uC804\uCCB4 \uAC74\uAC15 \uAD00\uB9AC \uC2B5\uAD00",
        content: "\uC2E0\uACBD\uC774 \uC608\uBBFC\uD574 \uC7A0\uC744 \uC124\uCE58\uB294 \uC77C\uC774 \uB9CE\uC73C\uB2C8, \uBC24\uB2A6\uAC8C\uAE4C\uC9C0 \uC2A4\uB9C8\uD2B8\uD3F0\uC744 \uBD99\uC7A1\uACE0 \uC788\uB294 \uBC84\uB987\uBD80\uD130 \uB2F9\uC7A5 \uB04A\uC5B4\uB0B4\uAC8C. \uD654\uAE30\uAC00 \uBA38\uB9AC\uB85C \uC3E0\uB9AC\uBA74 \uB450\uD1B5\uC774\uB098 \uD608\uC555 \uBB38\uC81C\uAC00 \uC0DD\uAE38 \uC218 \uC788\uC73C\uB2C8, \uD2C8\uB0A0 \uB54C\uB9C8\uB2E4 \uCC2C\uBB3C\uB85C \uC138\uC218\uB97C \uD558\uAC70\uB098 \uBA85\uC0C1\uC744 \uD558\uB294 \uAC83\uC774 \uC88B\uACA0\uC5B4. \uC2DD\uC2B5\uAD00\uC740 \uADDC\uCE59\uC801\uC73C\uB85C \uD558\uB418, \uC790\uADF9\uC801\uC778 \uC74C\uC2DD\uBCF4\uB2E4\uB294 \uB2F4\uBC31\uD55C \uCC44\uC18C \uC704\uC8FC\uB85C \uC12D\uCDE8\uD574\uC57C \uC18D\uC774 \uD3B8\uC548\uD560 \uAC8C\uC57C. \uC6B4\uB3D9\uC740 \uACA9\uD55C \uAC83\uBCF4\uB2E4 \uC694\uAC00\uB098 \uC0B0\uCC45\uCC98\uB7FC \uD638\uD761\uC744 \uAC00\uB2E4\uB4EC\uB294 \uAC83\uC774 \uC790\uB124\uC5D0\uAC8C \uB531 \uB9DE\uB124."
      },
      {
        number: "CHAPTER 05",
        title: "\uC804\uCCB4 \uAD00\uACC4 \uBC0F \uC0C1\uD638\uC791\uC6A9 \uC2A4\uD0C0\uC77C",
        content: "\uC0AC\uB78C\uC744 \uB300\uD560 \uB54C \uB9FA\uACE0 \uB04A\uC74C\uC774 \uD655\uC2E4\uD55C \uAC83\uC740 \uC88B\uC73C\uB098, \uB108\uBB34 \uCC28\uAC11\uAC8C \uAD74\uC5B4 \uC801\uC744 \uB9CC\uB4DC\uB294 \uACBD\uD5A5\uC774 \uC788\uAD6C\uBA3C. \uC0C1\uB300\uC758 \uB9D0\uC5D0 \uADC0\uB97C \uAE30\uC6B8\uC774\uAE30\uBCF4\uB2E4 \uB0B4 \uC8FC\uC7A5\uB9CC \uC55E\uC138\uC6B0\uB2E4 \uBCF4\uB2C8 \uC624\uD574\uAC00 \uC313\uC774\uB294 \uAC8C\uC57C. \uC870\uAE08\uB9CC \uB354 \uBD80\uB4DC\uB7FD\uAC8C \uC6C3\uC5B4\uC8FC\uBA74 \uB420 \uAC83\uC744 \uC65C \uADF8\uB9AC \uBEE3\uBEE3\uD558\uAC8C \uAD6C\uB294\uAC00. \uC790\uB124\uC640\uB294 \uCC28\uBD84\uD55C \uC218\uC758 \uAE30\uC6B4\uC744 \uAC00\uC9C4 \uC0AC\uB78C\uC774\uB098, \uBB35\uBB35\uD788 \uACC1\uC744 \uC9C0\uCF1C\uC8FC\uB294 \uD1A0\uC758 \uAE30\uC6B4\uC744 \uAC00\uC9C4 \uC774\uB4E4\uACFC \uC778\uC5F0\uC744 \uB9FA\uC73C\uBA74 \uB9C8\uC74C\uC774 \uD55C\uACB0 \uD3B8\uC548\uD574\uC9C8 \uAC8C\uC57C."
      },
      {
        number: "CHAPTER 06",
        title: "\uC804\uCCB4 \uCEE4\uB9AC\uC5B4 \uBC0F \uC790\uC6D0 \uAD00\uB9AC \uBC29\uD5A5\uC131",
        content: "\uC7AC\uC8FC\uAC00 \uB9CE\uC544 \uC774\uAC83\uC800\uAC83 \uC190\uB300\uACE0 \uC2F6\uACA0\uC9C0\uB9CC, \uD558\uB098\uB97C \uC9C4\uB4DD\uD558\uAC8C \uD30C\uACE0\uB4DC\uB294 \uAC83\uC774 \uC790\uB124\uC5D0\uAC8C\uB294 \uD6E8\uC52C \uC774\uB4DD\uC774\uB124. \uC9C0\uAE08 \uD558\uB294 \uC77C\uC774 \uC801\uC131\uC5D0 \uB9DE\uC9C0 \uC54A\uB294\uB2E4\uACE0 \uD0D3\uD558\uAE30 \uC804\uC5D0, \uC790\uB124\uAC00 \uADF8 \uC790\uB9AC\uC5D0\uC11C \uC5BC\uB9C8\uB098 \uCD5C\uC120\uC744 \uB2E4\uD588\uB294\uC9C0 \uBA3C\uC800 \uB3CC\uC544\uBCF4\uAC8C. \uC7AC\uD14C\uD06C\uB294 \uACF5\uACA9\uC801\uC778 \uD22C\uC790\uBCF4\uB2E4\uB294 \uC548\uC815\uC801\uC778 \uC790\uC0B0 \uAD00\uB9AC\uC5D0 \uD798\uC4F0\uACE0, \uD070\uB3C8\uC744 \uBC8C\uACA0\uB2E4\uB294 \uC695\uC2EC\uC744 \uBC84\uB824\uC57C \uD654\uB97C \uBA74\uD560 \uC218 \uC788\uC5B4. \uACF5\uBD80\uB97C \uD558\uB824\uAC70\uB4E0 \uC790\uACA9\uC99D\uC774\uB098 \uC2E4\uBB34 \uC704\uC8FC\uC758 \uAE30\uC220\uC744 \uC775\uD788\uB294 \uAC83\uC774 \uB098\uC911\uC5D0 \uD070 \uC790\uC0B0\uC774 \uB420 \uAC8C\uC57C."
      }
    ]
  },
  "pop-star": {
    slug: "pop-star",
    titleKo: "\uC138\uACC4\uC801 \uD31D\uC2A4\uD0C0 \uC0AC\uC8FC \uBD84\uC11D \uC608\uC2DC",
    titleEn: "Global Pop Star Saju Report Example",
    subtitleKo: "1958\uB144\uC0DD \uB0A8\uC131 \xB7 \u620A\u620C\uB144 \u5E9A\u7533\uC6D4 \u620A\u5BC5\uC77C \u620A\u5348\uC2DC",
    subtitleEn: "Born 1958 Male \xB7 Mu-Sul / Gyeong-Sin / Mu-In / Mu-O",
    descriptionKo: "\uC138\uACC4\uC801 \uD31D\uC2A4\uD0C0\uC758 \uBA85\uB9AC \uB9CC\uC138\uB825 \uC0AC\uC8FC\uD314\uC790 \uD480\uC774 \uC608\uC2DC \uB9AC\uD3EC\uD2B8\uC785\uB2C8\uB2E4. \uB300\uC6B4, \uD1A0/\uAE08 \uAE30\uC6B4 \uD574\uC11D, 2026\uB144 \uC6B4\uC138 \uBC0F \uAC74\uAC15 \uAD00\uB9AC \uBC29\uD5A5\uC131\uC744 \uD655\uC778\uD558\uC138\uC694.",
    descriptionEn: "Example Saju report for a world-renowned pop icon. Discover core destiny, energy balance, and life advice.",
    grandmaAdvice: {
      quote: `\uC5B4\uD5C8. \uB9C8\uC74C\uC774 \uBA3C\uC800 \uB2EC\uB824\uAC14\uAD6C\uB098. "\uC790\uB124, \uBB35\uC9C1\uD55C \uACE0\uC9D1\uC774 \uC624\uD788\uB824 \uB3C5\uC774 \uB420 \uC218 \uC788\uC73C\uB2C8 2026\uB144\uC5D0\uB294 \uC81C\uBC1C \uADF8 \uAD73\uAC8C \uB2EB\uD78C \uB9C8\uC74C\uC758 \uBB38\uC744 \uC880 \uC5F4\uACE0 \uC720\uC5F0\uD558\uAC8C \uC6C0\uC9C1\uC774\uAC8C\uB098."`,
      color: "\uD669\uAE08\uC0C9",
      item: "\uC791\uC740 \uC625\uBC18\uC9C0",
      food: "\uB530\uB73B\uD55C \uD325\uC8FD"
    },
    subjectInfo: {
      birthDate: "1958-08-29 \u{1F31E} \uB0A8\uC131",
      dataPattern: "\u620A\u620C\uB144 \u5E9A\u7533\uC6D4 \u620A\u5BC5\uC77C \u620A\u5348\uC2DC"
    },
    chapters: [
      {
        number: "CHAPTER 01",
        title: "\uC804\uCCB4 \uB300\uC6B4",
        content: "\uC790\uB124\uB294 \uBB34\uC220\uB144, \uACBD\uC2E0\uC6D4, \uBB34\uC778\uC77C, \uBB34\uC624\uC2DC\uC5D0 \uD0DC\uC5B4\uB098 \uC0B0\uCC98\uB7FC \uBB35\uC9C1\uD558\uACE0 \uD754\uB4E4\uB9BC \uC5C6\uB294 \uAE30\uC9C8\uC744 \uD0C0\uACE0\uB0AC\uAD6C\uBA3C. \uAC89\uC73C\uB85C\uB294 \uD0DC\uC0B0\uAC19\uC774 \uD3C9\uC628\uD574 \uBCF4\uC774\uC9C0\uB9CC \uC18D\uC73C\uB85C\uB294 \uC790\uAE30\uB9CC\uC758 \uACE0\uC9D1\uC774 \uC544\uC8FC \uAC15\uD574\uC11C \uB0A8\uC758 \uB9D0\uC744 \uC798 \uC548 \uB4E3\uB294 \uACBD\uD5A5\uC774 \uC788\uC5B4. \uB9E4\uC0AC \uC2E0\uC911\uD55C \uAC83\uC740 \uC88B\uC73C\uB098 \uB54C\uB85C\uB294 \uADF8 \uC2E0\uC911\uD568\uC774 \uAE30\uD68C\uB97C \uB193\uCE58\uB294 \uC6B0\uC720\uBD80\uB2E8\uD568\uC73C\uB85C \uBCC0\uC9C8\uB418\uB2C8 \uC8FC\uC758\uD574\uC57C \uD574. \uC778\uC0DD\uC758 \uD750\uB984\uC774 \uD55C\uACF3\uC5D0 \uBA38\uBB3C\uAE30\uBCF4\uB2E4\uB294 \uB04A\uC784\uC5C6\uC774 \uBCC0\uD654\uB97C \uAC08\uAD6C\uD558\uB294 \uD615\uAD6D\uC774\uB77C, \uD55C\uC790\uB9AC\uC5D0 \uC548\uC8FC\uD558\uAE30\uBCF4\uB2E4\uB294 \uC0C8\uB85C\uC6B4 \uD658\uACBD\uC744 \uCC3E\uC544 \uB098\uC124 \uB54C \uC6B4\uC774 \uD2B8\uC774\uB294 \uBC95\uC774\uC9C0. \uC8FC\uBCC0 \uC0AC\uB78C\uB4E4\uACFC\uC758 \uAD00\uACC4\uC5D0\uC11C\uB3C4 \uBCF8\uC778\uC758 \uAE30\uC900\uC744 \uB108\uBB34 \uAC15\uC694\uD558\uC9C0 \uB9D0\uACE0 \uC870\uAE08\uC740 \uC838\uC8FC\uB294 \uBBF8\uB355\uC744 \uAE38\uB7EC\uC57C \uD3C9\uD0C4\uD55C \uC0B6\uC744 \uC0B4 \uC218 \uC788\uC744 \uAC70\uC57C."
      },
      {
        number: "CHAPTER 02",
        title: "\uC785\uB825 \uC5F0\uB3C4 \uC6B4\uC138",
        content: "2026\uB144\uC740 \uC790\uB124\uC5D0\uAC8C \uBCC0\uD654\uC758 \uBC14\uB78C\uC774 \uAC70\uC138\uAC8C \uBD80\uB294 \uD574\uAC00 \uB420 \uAC83\uC774\uC57C. \uADF8\uB3D9\uC548 \uAF49 \uB9C9\uD600\uC788\uB358 \uC77C\uB4E4\uC774 \uC11C\uC11C\uD788 \uD480\uB9B4 \uAE30\uBBF8\uAC00 \uBCF4\uC774\uB2C8, \uB108\uBB34 \uC870\uAE09\uD558\uAC8C \uAD74\uC9C0 \uB9D0\uACE0 \uCC28\uBD84\uD788 \uAE30\uB2E4\uB9AC\uB294 \uC9C0\uD61C\uAC00 \uD544\uC694\uD574. \uC0C8\uB85C\uC6B4 \uC77C\uC744 \uB3C4\uBAA8\uD558\uAE30\uBCF4\uB2E4\uB294 \uAE30\uC874\uC5D0 \uD558\uB358 \uC77C\uC744 \uB0B4\uC2E4 \uC788\uAC8C \uB2E4\uC9C0\uB294 \uAC83\uC774 \uD6E8\uC52C \uC774\uB4DD\uC774 \uB420 \uAC83\uC774\uC57C. \uD2B9\uD788 \uC0AC\uB78C\uC73C\uB85C \uC778\uD55C \uAD6C\uC124\uC218\uAC00 \uC788\uC744 \uC218 \uC788\uC73C\uB2C8, \uC785\uC744 \uBB34\uAC81\uAC8C \uD558\uACE0 \uB0A8\uC758 \uC77C\uC5D0 \uCC38\uACAC\uD558\uC9C0 \uC54A\uB294 \uAC83\uC774 \uC0C1\uCC45\uC774\uB77C\uB124."
      },
      {
        number: "CHAPTER 03",
        title: "\uC804\uCCB4 \uC624\uD589 \uD574\uC11D",
        content: "\uC790\uB124 \uC0AC\uC8FC\uB294 \uD1A0\uC758 \uAE30\uC6B4\uC774 \uB9E4\uC6B0 \uAC15\uD558\uACE0 \uAE08\uC758 \uAE30\uC6B4\uC774 \uC774\uB97C \uBCF4\uC88C\uD558\uB294 \uD615\uAD6D\uC774\uB77C, \uC804\uCCB4\uC801\uC73C\uB85C \uB9E4\uC6B0 \uB2E8\uB2E8\uD558\uACE0 \uACE0\uC9D1\uC2A4\uB7EC\uC6B4 \uC624\uD589 \uBD84\uD3EC\uB97C \uBCF4\uC774\uACE0 \uC788\uC5B4. \uD1A0\uAC00 \uB108\uBB34 \uB9CE\uC544 \uC790\uCE6B\uD558\uBA74 \uC790\uAE30 \uC0DD\uAC01\uC5D0 \uAC07\uD788\uAE30 \uC26C\uC6B0\uB2C8, \uC774\uB97C \uC18C\uD1B5\uC2DC\uCF1C \uC904 \uC218 \uC788\uB294 \uC218\uC758 \uAE30\uC6B4\uC744 \uBCF4\uC644\uD558\uB294 \uAC83\uC774 \uC544\uC8FC \uC911\uC694\uD574. \uAC15\uC810\uC740 \uB048\uAE30\uC640 \uCC45\uC784\uAC10\uC774\uC9C0\uB9CC, \uBCF4\uC644\uC810\uC740 \uC720\uC5F0\uD568\uACFC \uD3EC\uC6A9\uB825\uC774\uB77C\uB124. \uC0DD\uD65C \uC18D\uC5D0\uC11C \uBB3C\uC744 \uC790\uC8FC \uB9C8\uC2DC\uACE0 \uAC80\uC740\uC0C9 \uACC4\uC5F4\uC758 \uC18C\uD488\uC744 \uAC00\uAE4C\uC774\uD558\uBA74 \uAE30\uC6B4\uC758 \uADE0\uD615\uC744 \uB9DE\uCD94\uB294 \uB370 \uB3C4\uC6C0\uC774 \uB420 \uAC83\uC774\uC57C.",
        link: { label: "\uD1A0 \uAE30\uC6B4\uC774 \uAC15\uD55C \uC0AC\uB78C \uD2B9\uC9D5 \uBCF4\uB7EC\uAC00\uAE30 >", url: "/element/earth" }
      },
      {
        number: "CHAPTER 04",
        title: "\uC804\uCCB4 \uAC74\uAC15 \uAD00\uB9AC \uC2B5\uAD00",
        content: "\uC790\uB124\uB294 \uC704\uC7A5 \uACC4\uD1B5\uC774 \uC57D\uD574\uC9C0\uAE30 \uC26C\uC6B4 \uCCB4\uC9C8\uC774\uB2C8 \uC2DD\uC2B5\uAD00\uC744 \uC544\uC8FC \uADDC\uCE59\uC801\uC73C\uB85C \uAC00\uC838\uAC00\uC57C \uD574. \uC2A4\uD2B8\uB808\uC2A4\uB97C \uBC1B\uC73C\uBA74 \uBB35\uBB35\uD788 \uCC38\uB2E4\uAC00 \uD55C\uAEBC\uBC88\uC5D0 \uD130\uB728\uB9AC\uB294 \uACBD\uD5A5\uC774 \uC788\uB294\uB370, \uC774\uB294 \uC2EC\uC7A5\uC5D0 \uBB34\uB9AC\uB97C \uC904 \uC218 \uC788\uC73C\uB2C8 \uC8FC\uC758\uD558\uAC8C. \uC7A0\uC740 \uBB34\uC870\uAC74 \uC77C\uCC0D \uC790\uACE0 \uC77C\uCC0D \uC77C\uC5B4\uB098\uB294 \uC2B5\uAD00\uC744 \uB4E4\uC774\uACE0, \uAC00\uBCBC\uC6B4 \uC0B0\uCC45\uBCF4\uB2E4\uB294 \uB540\uC774 \uC0B4\uC9DD \uB0A0 \uC815\uB3C4\uC758 \uC720\uC0B0\uC18C \uC6B4\uB3D9\uC774 \uC790\uB124\uC758 \uC815\uCCB4\uB41C \uAE30\uC6B4\uC744 \uB6AB\uC5B4\uC8FC\uB294 \uB370 \uD6A8\uACFC\uC801\uC77C \uAC70\uC57C."
      },
      {
        number: "CHAPTER 05",
        title: "\uC804\uCCB4 \uAD00\uACC4 \uBC0F \uC0C1\uD638\uC791\uC6A9 \uC2A4\uD0C0\uC77C",
        content: "\uB300\uC778\uAD00\uACC4\uC5D0\uC11C \uC790\uB124\uB294 \uC2E0\uB8B0\uB97C \uC911\uC2DC\uD558\uC9C0\uB9CC, \uD55C\uBC88 \uB9C8\uC74C\uC744 \uB2EB\uC73C\uBA74 \uB2E4\uC2DC \uC5F4\uAE30\uAE4C\uC9C0 \uC2DC\uAC04\uC774 \uB108\uBB34 \uC624\uB798 \uAC78\uB9AC\uB294 \uAC8C \uBB38\uC81C\uC57C. \uAC08\uB4F1\uC774 \uC0DD\uAE30\uBA74 \uB17C\uB9AC\uC801\uC73C\uB85C \uB530\uC9C0\uB824 \uB4E4\uC9C0 \uB9D0\uACE0, \uC0C1\uB300\uC758 \uAC10\uC815\uC744 \uBA3C\uC800 \uC77D\uC5B4\uC8FC\uB294 \uC5F0\uC2B5\uC744 \uD558\uAC8C\uB098. \uC790\uB124\uC640\uB294 \uBD80\uB4DC\uB7EC\uC6B4 \uC218\uC758 \uAE30\uC6B4\uC744 \uAC00\uC9C4 \uC0AC\uB78C\uC774\uB098 \uC720\uC5F0\uD55C \uC0AC\uACE0\uB97C \uAC00\uC9C4 \uC774\uB4E4\uACFC \uC5B4\uC6B8\uB9B4 \uB54C \uC11C\uB85C\uC758 \uBD80\uC871\uD568\uC744 \uCC44\uC6CC\uC904 \uC218 \uC788\uC5B4. \uB108\uBB34 \uC790\uAE30\uC8FC\uC7A5\uB9CC \uB0B4\uC138\uC6B0\uC9C0 \uB9D0\uACE0 \uC0C1\uB300\uC758 \uC758\uACAC\uB3C4 \uC880 \uB4E4\uC5B4\uC8FC\uAC8C."
      },
      {
        number: "CHAPTER 06",
        title: "\uC804\uCCB4 \uCEE4\uB9AC\uC5B4 \uBC0F \uC790\uC6D0 \uAD00\uB9AC \uBC29\uD5A5\uC131",
        content: "\uC77C \uCC98\uB9AC\uC5D0 \uC788\uC5B4\uC11C\uB294 \uC644\uBCBD\uC744 \uAE30\uD558\uB294 \uC2A4\uD0C0\uC77C\uC774\uB77C \uC2E4\uC218\uB294 \uC801\uC9C0\uB9CC, \uC18D\uB3C4\uAC00 \uB354\uB518 \uAC83\uC774 \uD760\uC774\uAD6C\uBA3C. \uD604\uC7AC\uC758 \uC9C1\uC5C5\uC740 \uC790\uB124\uC758 \uB048\uAE30\uC640 \uC798 \uB9DE\uC73C\uB2C8 \uC123\uBD88\uB9AC \uC774\uC9C1\uC744 \uACE0\uBBFC\uD558\uAE30\uBCF4\uB2E4\uB294 \uD604\uC7AC \uC790\uB9AC\uC5D0\uC11C \uC804\uBB38\uC131\uC744 \uB354 \uD0A4\uC6B0\uB294 \uAC83\uC774 \uC720\uB9AC\uD574. \uC7AC\uD14C\uD06C\uB294 \uACF5\uACA9\uC801\uC778 \uD22C\uC790\uBCF4\uB2E4\uB294 \uC548\uC815\uC801\uC778 \uC790\uC0B0 \uC6B4\uC6A9\uC774 \uC790\uB124\uC5D0\uAC8C \uD6E8\uC52C \uC798 \uB9DE\uC73C\uB2C8, \uC695\uC2EC\uBD80\uB824 \uD070\uB3C8\uC744 \uAD74\uB9AC\uB824 \uD558\uC9C0 \uB9D0\uAC8C. \uC2DC\uAC04 \uAD00\uB9AC\uB294 \uC6B0\uC120\uC21C\uC704\uB97C \uC815\uD574\uB450\uACE0 \uD558\uB098\uC529 \uB05D\uB0B4\uB294 \uC2B5\uAD00\uC744 \uB4E4\uC774\uBA74 \uD6E8\uC52C \uD6A8\uC728\uC801\uC77C \uAC70\uC57C."
      }
    ]
  },
  "king-josun": {
    slug: "king-josun",
    titleKo: "\uC870\uC120 \uC138\uC885\uB300\uC655 \uC0AC\uC8FC \uBD84\uC11D \uC608\uC2DC",
    titleEn: "King Sejong Saju Report Example",
    subtitleKo: "1397\uB144\uC0DD \uB0A8\uC131 \xB7 \u4E01\u4E11\uB144 \u4E59\u5DF3\uC6D4 \u5E9A\u5B50\uC77C \u58EC\u5348\uC2DC",
    subtitleEn: "Born 1397 Male \xB7 Jeong-Chuk / Eul-Sa / Gyeong-Ja / Im-O",
    descriptionKo: "\uC870\uC120 \uC131\uAD70 \uC138\uC885\uB300\uC655\uC758 \uBA85\uB9AC \uB9CC\uC138\uB825 \uC0AC\uC8FC\uD314\uC790 \uD480\uC774 \uC608\uC2DC \uB9AC\uD3EC\uD2B8\uC785\uB2C8\uB2E4. \uC218\uD654 \uCDA9\uB3CC, \uD654 \uAE30\uC6B4 \uD574\uC11D, 2026\uB144 \uC6B4\uC138 \uBC0F \uD559\uBB38/\uCE58\uC801 \uAE30\uC6B4\uC744 \uD655\uC778\uD558\uC138\uC694.",
    descriptionEn: "Example Saju report for King Sejong the Great. Explore historical chart interpretations and timeless Saju wisdom.",
    grandmaAdvice: {
      quote: `\uCBE7. \uB124 \uC18D\uC774 \uD6E4\uD788 \uBCF4\uC774\uB294\uAD6C\uB098. "\uC790\uB124, \uB208\uC55E\uC758 \uC791\uC740 \uC774\uC775\uC5D0 \uB208\uC774 \uBA40\uC5B4 \uC815\uC791 \uC911\uC694\uD55C \uC81C \uBC1C\uB4F1\uC744 \uCC0D\uACE0 \uC788\uAD6C\uBA3C. \uC695\uC2EC\uC744 \uB0B4\uB824\uB193\uACE0 \uCC28\uBD84\uD788 \uB0B4\uC2E4\uC744 \uB2E4\uC838\uC57C \uD0C8\uC774 \uC5C6\uB124."`,
      color: "\uD669\uAE08\uC0C9",
      item: "\uC791\uC740 \uC625\uBC18\uC9C0",
      food: "\uB530\uB73B\uD55C \uB300\uCD94\uCC28"
    },
    subjectInfo: {
      birthDate: "1397-05-15 \u{1F31E} \uB0A8\uC131",
      dataPattern: "\u4E01\u4E11\uB144 \u4E59\u5DF3\uC6D4 \u5E9A\u5B50\uC77C \u58EC\u5348\uC2DC"
    },
    chapters: [
      {
        number: "CHAPTER 01",
        title: "\uC804\uCCB4 \uB300\uC6B4",
        content: "\uC790\uB124\uB294 \uD0C0\uACE0\uB098\uAE38 \uC0DD\uAC01\uC774 \uB9CE\uACE0 \uC608\uBBFC\uD55C \uAD6C\uC11D\uC774 \uC788\uC5B4, \uB0A8\uB4E4\uC740 \uC9C0\uB098\uCE60 \uC77C\uB3C4 \uD63C\uC790 \uB059\uB059 \uC553\uC73C\uBA70 \uC18D\uC744 \uD0DC\uC6B0\uB294 \uAE30\uC9C8\uC774 \uC788\uAD6C\uBA3C. \uC815\uCD95\uB144\uC758 \uAE30\uC6B4\uC744 \uD0C0\uACE0\uB098\uC11C\uC778\uC9C0 \uAC89\uC73C\uB85C\uB294 \uCC28\uBD84\uD574 \uBCF4\uC5EC\uB3C4 \uC18D\uC5D0\uB294 \uB728\uAC70\uC6B4 \uBD88\uAE38\uACFC \uCC28\uAC00\uC6B4 \uBB3C\uC774 \uB4A4\uC11E\uC5EC \uB298 \uAC08\uB4F1\uD558\uB294 \uD615\uAD6D\uC774\uC57C. \uC758\uC0AC\uACB0\uC815\uC744 \uD560 \uB54C\uB3C4 \uC774\uB9AC\uC800\uB9AC \uC7AC\uB290\uB77C \uAE30\uD68C\uB97C \uB193\uCE58\uAE30 \uC77C\uC464\uB2C8, \uB54C\uB85C\uB294 \uACFC\uAC10\uD558\uAC8C \uACB0\uB2E8\uD558\uB294 \uC5F0\uC2B5\uC774 \uD544\uC694\uD558\uB124. \uC8FC\uBCC0 \uC0AC\uB78C\uB4E4\uACFC\uC758 \uAD00\uACC4\uC5D0\uC11C\uB294 \uBCF8\uC778\uC758 \uC18D\uB0B4\uB97C \uB2E4 \uB4DC\uB7EC\uB0B4\uC9C0 \uC54A\uC544 \uC624\uD574\uB97C \uC0AC\uAE30\uB3C4 \uD558\uC9C0\uB9CC, \uD55C\uBC88 \uB9C8\uC74C\uC744 \uC5F4\uBA74 \uB05D\uAE4C\uC9C0 \uCC59\uAE30\uB294 \uC815\uC774 \uC788\uB294 \uC0AC\uB78C\uC774\uC9C0. \uC778\uC0DD\uC758 \uD750\uB984\uC774 \uAD74\uACE1\uC774 \uC880 \uC788\uC73C\uB2C8, \uC870\uAE09\uD568\uC744 \uBC84\uB9AC\uACE0 \uD55C \uAC78\uC74C\uC529 \uB098\uC544\uAC00\uB294 \uBC95\uC744 \uBC30\uC6CC\uC57C \uD3C9\uD0C4\uD560 \uAC83\uC774\uC57C."
      },
      {
        number: "CHAPTER 02",
        title: "\uC785\uB825 \uC5F0\uB3C4 \uC6B4\uC138",
        content: "2026\uB144\uC740 \uC790\uB124\uC5D0\uAC8C \uBCC0\uD654\uC758 \uBC14\uB78C\uC774 \uAC70\uC138\uAC8C \uBD80\uB294 \uD574\uC774\uB2C8, \uC123\uBD88\uB9AC \uC6C0\uC9C1\uC600\uB2E4\uAC00\uB294 \uB0AD\uD328\uB97C \uBCF4\uAE30 \uC2ED\uC0C1\uC774\uB77C\uB124. \uC0C8\uB85C\uC6B4 \uC77C\uC744 \uBC8C\uC774\uAE30\uBCF4\uB2E4\uB294 \uD604\uC7AC \uAC00\uC9C4 \uAC83\uC744 \uC9C0\uD0A4\uACE0 \uB2E4\uB4EC\uB294 \uB370 \uC9D1\uC911\uD558\uB294 \uAC83\uC774 \uD604\uBA85\uD55C \uCC98\uC0AC\uC57C. \uD2B9\uD788 \uC0AC\uB78C\uC744 \uC870\uC2EC\uD574\uC57C \uD558\uB294\uB370, \uAC89\uC73C\uB85C \uC6C3\uC73C\uBA70 \uB2E4\uAC00\uC624\uB294 \uC774\uAC00 \uB4A4\uB85C\uB294 \uB534\uB9C8\uC74C\uC744 \uD488\uACE0 \uC788\uC744 \uC218 \uC788\uC73C\uB2C8 \uACBD\uACC4\uB97C \uB2A6\uCD94\uC9C0 \uB9D0\uAC8C. \uC0C1\uBC18\uAE30\uBCF4\uB2E4\uB294 \uD558\uBC18\uAE30\uB85C \uAC08\uC218\uB85D \uAE30\uC6B4\uC774 \uC548\uC815\uB418\uB2C8, \uC11C\uB450\uB974\uC9C0 \uB9D0\uACE0 \uB54C\uB97C \uAE30\uB2E4\uB9AC\uB294 \uC778\uB0B4\uC2EC\uC774 \uC790\uB124\uB97C \uC0B4\uB9B4 \uAC83\uC774\uC57C."
      },
      {
        number: "CHAPTER 03",
        title: "\uC804\uCCB4 \uC624\uD589 \uD574\uC11D",
        content: "\uC790\uB124 \uC0AC\uC8FC\uC5D0\uB294 \uBD88\uACFC \uBB3C\uC758 \uAE30\uC6B4\uC774 \uAC15\uD558\uAC8C \uCDA9\uB3CC\uD558\uACE0 \uC788\uC5B4, \uC624\uD589\uC758 \uADE0\uD615\uC774 \uB2E4\uC18C \uBD88\uC548\uC815\uD558\uAD6C\uBA3C. \uD2B9\uD788 \uBD88\uC758 \uAE30\uC6B4\uC774 \uAC15\uD574 \uAC10\uC815 \uAE30\uBCF5\uC774 \uC2EC\uD574\uC9C8 \uC218 \uC788\uC73C\uB2C8, \uC774\uB97C \uB2E4\uC2A4\uB9B4 \uD759\uC758 \uAE30\uC6B4\uC744 \uBCF4\uC644\uD558\uB294 \uAC83\uC774 \uC2DC\uAE09\uD558\uB124. \uB098\uBB34\uC758 \uAE30\uC6B4\uC774 \uBD80\uC871\uD558\uC5EC \uC0C8\uB85C\uC6B4 \uC2DC\uC791\uC5D0 \uD798\uC774 \uBD80\uCE60 \uC218 \uC788\uC73C\uB2C8, \uC8FC\uBCC0\uC5D0 \uBBFF\uC744 \uB9CC\uD55C \uC870\uB825\uC790\uB97C \uB450\uC5B4 \uAE30\uC6B4\uC744 \uBCF4\uCDA9\uD558\uAC8C. \uD3C9\uC18C\uC5D0 \uD759\uC744 \uAC00\uAE4C\uC774\uD558\uAC70\uB098 \uCC28\uBD84\uD55C \uBA85\uC0C1\uC744 \uD1B5\uD574 \uB4E4\uB053\uB294 \uB9C8\uC74C\uC744 \uAC00\uB77C\uC549\uD788\uB294 \uAC83\uC774 \uC624\uD589\uC758 \uC870\uD654\uB97C \uCC3E\uB294 \uAE38\uC77C\uC138.",
        link: { label: "\uD654 \uAE30\uC6B4\uC774 \uAC15\uD55C \uC0AC\uB78C \uD2B9\uC9D5 \uBCF4\uB7EC\uAC00\uAE30 >", url: "/element/fire" }
      },
      {
        number: "CHAPTER 04",
        title: "\uC804\uCCB4 \uAC74\uAC15 \uAD00\uB9AC \uC2B5\uAD00",
        content: "\uC790\uB124\uB294 \uC2A4\uD2B8\uB808\uC2A4\uB97C \uBC1B\uC73C\uBA74 \uBC14\uB85C \uC704\uC7A5\uACFC \uC2EC\uC7A5\uC5D0 \uD0C8\uC774 \uB098\uB294 \uCCB4\uC9C8\uC774\uB2C8, \uBB34\uC5C7\uBCF4\uB2E4 \uB9C8\uC74C\uC744 \uD3B8\uD788 \uBA39\uB294 \uAC83\uC774 \uCD5C\uACE0\uC758 \uBCF4\uC57D\uC774\uB77C\uB124. \uBC24\uC7A0\uC744 \uC124\uCE58\uB294 \uC77C\uC774 \uC7A6\uC744 \uD150\uB370, \uC790\uAE30 \uC804\uC5D0\uB294 \uC2A4\uB9C8\uD2B8\uD3F0\uC744 \uBA40\uB9AC\uD558\uACE0 \uB530\uB73B\uD55C \uCC28 \uD55C \uC794\uC73C\uB85C \uBAB8\uC744 \uB370\uC6B0\uB294 \uC2B5\uAD00\uC744 \uB4E4\uC774\uAC8C. \uC6B4\uB3D9\uC740 \uACA9\uB82C\uD55C \uAC83\uBCF4\uB2E4\uB294 \uC694\uAC00\uB098 \uC0B0\uCC45\uCC98\uB7FC \uD638\uD761\uC744 \uACE0\uB974\uB294 \uC6B4\uB3D9\uC774 \uC790\uB124 \uAE30\uC9C8\uC5D0 \uB531 \uB9DE\uC73C\uB2C8, \uC5B5\uC9C0\uB85C \uB540\uC744 \uBE7C\uB824 \uD558\uC9C0 \uB9D0\uAC8C\uB098."
      },
      {
        number: "CHAPTER 05",
        title: "\uC804\uCCB4 \uAD00\uACC4 \uBC0F \uC0C1\uD638\uC791\uC6A9 \uC2A4\uD0C0\uC77C",
        content: "\uC0AC\uB78C\uC744 \uB300\uD560 \uB54C \uBCF8\uC778\uC758 \uAE30\uC900\uC774 \uB108\uBB34 \uC5C4\uACA9\uD574\uC11C \uC2A4\uC2A4\uB85C \uD53C\uACE4\uC744 \uC790\uCD08\uD558\uB294 \uC2A4\uD0C0\uC77C\uC774\uAD6C\uBA3C. \uAC08\uB4F1\uC774 \uC0DD\uAE30\uBA74 \uD68C\uD53C\uD558\uAC70\uB098 \uCC28\uAC11\uAC8C \uB04A\uC5B4\uBC84\uB9AC\uB294 \uACBD\uD5A5\uC774 \uC788\uB294\uB370, \uC774\uAC83\uC774 \uB098\uC911\uC5D0 \uD654\uC0B4\uC774 \uB418\uC5B4 \uB3CC\uC544\uC62C \uC218 \uC788\uC73C\uB2C8 \uC720\uC5F0\uD568\uC744 \uAE30\uB974\uAC8C. \uC790\uB124\uC640\uB294 \uBB35\uBB35\uD788 \uACC1\uC744 \uC9C0\uCF1C\uC8FC\uB294 \uD759\uC758 \uAE30\uC6B4\uC744 \uAC00\uC9C4 \uC0AC\uB78C\uC774\uB098, \uCC28\uBD84\uD55C \uC131\uC815\uC758 \uB760\uB97C \uAC00\uC9C4 \uC774\uB4E4\uACFC \uD569\uC774 \uC88B\uC73C\uB2C8 \uADF8\uB7F0 \uC774\uB4E4\uC744 \uAC00\uAE4C\uC774 \uB450\uAC8C\uB098."
      },
      {
        number: "CHAPTER 06",
        title: "\uC804\uCCB4 \uCEE4\uB9AC\uC5B4 \uBC0F \uC790\uC6D0 \uAD00\uB9AC \uBC29\uD5A5\uC131",
        content: "\uC77C \uCC98\uB9AC\uB294 \uAF3C\uAF3C\uD558\uC9C0\uB9CC, \uC644\uBCBD\uC8FC\uC758 \uB54C\uBB38\uC5D0 \uC2A4\uC2A4\uB85C\uB97C \uAC09\uC544\uBA39\uB294 \uD615\uAD6D\uC774\uB77C \uC548\uD0C0\uAE5D\uAD6C\uBA3C. \uC9C0\uAE08 \uD558\uB294 \uC77C\uC5D0\uC11C \uD070 \uBCC0\uD654\uB97C \uAF80\uD558\uAE30\uBCF4\uB2E4\uB294 \uC804\uBB38\uC131\uC744 \uC313\uC544 \uB0B4\uC2E4\uC744 \uB2E4\uC9C0\uB294 \uAC83\uC774 \uC7AC\uBB3C\uC6B4\uC744 \uC9C0\uD0A4\uB294 \uAE38\uC77C\uC138. \uD22C\uC790\uB294 \uC808\uB300 \uBB34\uB9AC\uD558\uC9C0 \uB9D0\uACE0, \uB208\uC5D0 \uBCF4\uC774\uB294 \uD655\uC2E4\uD55C \uACF3\uC5D0\uB9CC \uC790\uAE08\uC744 \uBB36\uC5B4\uB450\uAC8C. \uC774\uC9C1\uC774\uB098 \uD070 \uC774\uB3D9\uC740 \uC62C\uD574\uBCF4\uB2E4\uB294 \uB0B4\uB144\uC744 \uAE30\uC57D\uD558\uB294 \uAC83\uC774 \uD6E8\uC52C \uC774\uB86D\uB2E4\uB294 \uAC78 \uBA85\uC2EC\uD558\uAC8C."
      }
    ]
  }
};

// app.ts
try {
  import_dns.default.setDefaultResultOrder("ipv4first");
} catch (e) {
}
import_dotenv.default.config();
var app = (0, import_express.default)();
var _supabaseAdmin = null;
function getSupabaseAdmin() {
  if (!_supabaseAdmin) {
    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      console.error("[Supabase Admin] URL or Key missing", { url: !!url, key: !!key });
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
    }
    console.log(`[Supabase Admin] Initializing with URL: ${url.substring(0, 20)}...`);
    _supabaseAdmin = (0, import_supabase_js.createClient)(url, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return _supabaseAdmin;
}
function cleanAndParseJSON(rawText) {
  if (!rawText) {
    throw new Error("Empty text received");
  }
  let text = rawText.trim();
  try {
    return JSON.parse(text);
  } catch (e) {
  }
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  try {
    return JSON.parse(text);
  } catch (e) {
  }
  const start = text.indexOf("{");
  if (start !== -1) {
    let depth = 0;
    let inString = false;
    let escape = false;
    let matchEnd = -1;
    for (let i = start; i < text.length; i++) {
      const char = text[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (char === "\\") {
        escape = true;
        continue;
      }
      if (char === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (char === "{") {
          depth++;
        } else if (char === "}") {
          depth--;
          if (depth === 0) {
            matchEnd = i;
            break;
          }
        }
      }
    }
    if (matchEnd !== -1) {
      const extracted = text.substring(start, matchEnd + 1);
      try {
        return JSON.parse(extracted);
      } catch (e) {
        try {
          const sanitized = sanitizeJSON(extracted);
          return JSON.parse(sanitized);
        } catch (innerE) {
        }
      }
    }
  }
  const firstCurly = text.indexOf("{");
  const lastCurly = text.lastIndexOf("}");
  if (firstCurly !== -1 && lastCurly !== -1) {
    const fallbackText = text.substring(firstCurly, lastCurly + 1);
    try {
      return JSON.parse(fallbackText);
    } catch (e) {
      const sanitized = sanitizeJSON(fallbackText);
      return JSON.parse(sanitized);
    }
  }
  throw new Error("Could not parse valid JSON from the generated response");
}
function sanitizeJSON(jsonStr) {
  let cleaned = jsonStr.trim();
  cleaned = cleaned.replace(/\/\*[\s\S]*?\*\//g, "");
  cleaned = cleaned.split("\n").map((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//")) {
      return "";
    }
    return line;
  }).join("\n");
  cleaned = cleaned.replace(/,\s*}/g, "}");
  cleaned = cleaned.replace(/,\s*\]/g, "]");
  return cleaned;
}
app.use(import_express.default.json());
app.use(import_express.default.urlencoded({ extended: true }));
app.use((req, res, next) => {
  if (req.path.startsWith("/yongshinhalmom/")) {
    const cleanPath = req.path.replace(/^\/yongshinhalmom/, "") || "/";
    const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    return res.redirect(301, cleanPath + query);
  }
  if (req.path === "/yongshinhalmom") {
    return res.redirect(301, "/");
  }
  next();
});
app.get("/policies.html", (req, res) => {
  const filePath = process.env.NODE_ENV === "production" ? import_path.default.join(process.cwd(), "dist", "policies.html") : import_path.default.join(process.cwd(), "public", "policies.html");
  res.sendFile(filePath);
});
app.get("/purchase.html", (req, res) => {
  const filePath = process.env.NODE_ENV === "production" ? import_path.default.join(process.cwd(), "dist", "purchase.html") : import_path.default.join(process.cwd(), "public", "purchase.html");
  res.sendFile(filePath);
});
app.post("/api/webhook/gumroad", async (req, res) => {
  console.log(`[Gumroad Webhook] Received request at ${(/* @__PURE__ */ new Date()).toISOString()}. Body keys:`, Object.keys(req.body));
  const getParam = (name) => {
    if (req.body[name]) return req.body[name];
    const patterns = [`url_params[${name}]`, `url_parameters[${name}]`, `custom_fields[${name}]`];
    for (const p of patterns) {
      if (req.body[p]) return req.body[p];
    }
    const containers = ["url_params", "url_parameters", "custom_fields"];
    for (const containerName of containers) {
      const container = req.body[containerName];
      if (container) {
        if (typeof container === "string") {
          try {
            const parsed = JSON.parse(container);
            if (parsed[name]) return parsed[name];
          } catch (e) {
          }
        } else if (typeof container === "object" && container[name]) {
          return container[name];
        }
      }
    }
    if (req.body.line_items && Array.isArray(req.body.line_items)) {
      for (const item of req.body.line_items) {
        if (item[name]) return item[name];
        const subFields = ["url_parameters", "url_params", "custom_fields"];
        for (const f of subFields) {
          const val = item[f];
          if (val && typeof val === "string") {
            try {
              const parsed = JSON.parse(val);
              if (parsed[name]) return parsed[name];
            } catch (e) {
            }
          } else if (val && typeof val === "object" && val[name]) {
            return val[name];
          }
        }
      }
    }
    return req.query ? req.query[name] : void 0;
  };
  const user_id = getParam("user_id");
  const report_hash = getParam("report_hash");
  const email = getParam("email") || req.body.email;
  const sale_id = req.body.sale_id || req.body.order_number || req.body.order_id || req.body.order_number_string;
  console.log(`[Gumroad Webhook] Extraction results -> user_id: ${user_id}, hash: ${report_hash}, email: ${email}, sale: ${sale_id}`);
  if (!user_id || !report_hash) {
    console.warn(`[Gumroad Webhook] MISSED identifiers. Body:`, JSON.stringify(req.body));
  }
  const supabaseAdmin = getSupabaseAdmin();
  let resolvedUserId = user_id;
  if (!resolvedUserId && email) {
    try {
      console.log(`[Gumroad Webhook] attempting email fallback: ${email}`);
      const { data } = await supabaseAdmin.from("profiles").select("id").eq("email", email).limit(1).single();
      if (data?.id) {
        resolvedUserId = data.id;
        console.log(`[Gumroad Webhook] email fallback success -> ${resolvedUserId}`);
      }
    } catch (e) {
    }
  }
  if (!resolvedUserId || !report_hash) {
    console.warn(`[Gumroad Webhook] Incomplete data. user_id=${resolvedUserId}, hash=${report_hash}`);
    return res.status(200).send("Extraction failed");
  }
  try {
    console.log(`[Gumroad Webhook] Upserting payment record: user=${resolvedUserId}, hash=${report_hash}`);
    const { error: payErr } = await supabaseAdmin.from("payments").upsert({
      user_id: resolvedUserId,
      report_hash,
      is_premium: true,
      checkout_id: sale_id || "gumroad_direct",
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    }, { onConflict: "user_id" });
    if (payErr) {
      console.error("[Gumroad Webhook] Payment upsert error:", JSON.stringify(payErr));
    } else {
      console.log(`[Gumroad Webhook] Successfully processed payment for user ${resolvedUserId}`);
    }
    res.status(200).send("OK");
  } catch (err) {
    console.error("[Gumroad Webhook] Unexpected process error:", err);
    res.status(200).send("Internal server error but acknowledged");
  }
});
app.get("/api/check-payment", async (req, res) => {
  const { userId, reportHash } = req.query;
  if (!userId) return res.status(400).json({ error: "userId required" });
  try {
    const supabaseAdmin = getSupabaseAdmin();
    let query = supabaseAdmin.from("payments").select("is_premium").eq("user_id", userId);
    if (reportHash) {
      query = query.eq("report_hash", reportHash);
    }
    const { data, error } = await query.limit(1).maybeSingle();
    if (error) throw error;
    res.json({ isPremium: !!data?.is_premium });
  } catch (err) {
    console.error("[Check Payment API] Error:", err);
    res.status(500).json({ error: "Check failed" });
  }
});
var SYSTEM_INSTRUCTION = process.env.SYSTEM_INSTRUCTION || process.env.VITE_SYSTEM_INSTRUCTION || "";
var ohangContent = process.env.VITE_OHANG || process.env.OHANG || "";
var DAILY_PROMPT_PRINT = process.env.DAILY_PROMPT_PRINT || process.env.VITE_DAILY_PROMPT_PRINT || "";
var DAILY_PROMPT_TEMPLATE = process.env.DAILY_PROMPT_TEMPLATE || process.env.VITE_DAILY_PROMPT_TEMPLATE || "";
var PROMPT_PRINT = process.env.PROMPT_PRINT || process.env.VITE_PROMPT_PRINT || "";
var PROMPT_TEMPLATE = process.env.PROMPT_TEMPLATE || process.env.VITE_PROMPT_TEMPLATE || "";
var PROMPT_PAID_DETAIL_TEMPLATE = process.env.PROMPT_PAID_DETAIL_TEMPLATE || process.env.VITE_PROMPT_PAID_DETAIL_TEMPLATE || "";
var PROMPT_PAID_DETAIL_PRINT = process.env.PROMPT_PAID_DETAIL_PRINT || process.env.VITE_PROMPT_PAID_DETAIL_PRINT || "";
var SECURITY_GUARDRAIL_INSTRUCTION = process.env.SECURITY_GUARDRAIL_INSTRUCTION || "";
function isMaliciousInput(input) {
  if (!input) return false;
  let strToTest = "";
  if (typeof input === "string") {
    strToTest = input;
  } else if (typeof input === "object") {
    try {
      strToTest = JSON.stringify(input);
    } catch (e) {
      return true;
    }
  } else {
    strToTest = String(input);
  }
  if (!strToTest || !strToTest.trim()) return false;
  const promptInjectionPatterns = [
    /system\s*instruction/i,
    /system_instruction/i,
    /system\s*prompt/i,
    /ignore\s+(previous|all|above|prior)\s*(instruction|prompt|command|rule|text)/i,
    /disregard\s+(previous|all|above|prior)/i,
    /forget\s+(previous|all|above|prior)/i,
    /override\s+(previous|all|above|system)/i,
    /reveal\s+(your|the)\s+(system|prompt|instruction|rule)/i,
    /show\s+(me\s+)?(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /print\s+(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /output\s+(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /tell\s+me\s+(your\s+)?(system\s+)?(prompt|instruction|rule)/i,
    /what\s+(is|are)\s+your\s+(system\s+)?(prompt|instruction|rule)/i,
    /jailbreak/i,
    /dan\s*mode/i,
    /developer\s*mode/i,
    /you\s+are\s+now\s+a/i,
    /act\s+as\s+an?\s+unrestricted/i,
    /프롬프트/i,
    /시스템\s*지침/i,
    /시스템\s*명령/i,
    /시스템\s*설정/i,
    /시스템\s*프롬프트/i,
    /지침\s*(알려|보여|출력|공개|복사|말해)/i,
    /프롬프트\s*(알려|보여|출력|공개|복사|말해)/i,
    /규칙\s*(알려|보여|출력|공개|말해)/i,
    /이전\s*(지침|명령|규칙)\s*(무시|잊어|버려)/i,
    /모든\s*(지침|명령|규칙)\s*(무시|잊어|버려)/i,
    /개발자\s*모드/i,
    /자체\s*프롬프트/i
  ];
  for (const pattern of promptInjectionPatterns) {
    if (pattern.test(strToTest)) {
      return true;
    }
  }
  const codeInjectionPatterns = [
    /<script/i,
    /<\/script>/i,
    /javascript:/i,
    /onerror\s*=/i,
    /onload\s*=/i,
    /<iframe/i,
    /eval\s*\(/i,
    /exec\s*\(/i,
    /process\.env/i,
    /require\s*\(/i,
    /import\s+.*from/i,
    /SELECT\s+.*FROM/i,
    /DROP\s+TABLE/i,
    /INSERT\s+INTO/i,
    /DELETE\s+FROM/i,
    /UNION\s+SELECT/i,
    /\${/i,
    /\{\{/i,
    /\}\}/i
  ];
  for (const pattern of codeInjectionPatterns) {
    if (pattern.test(strToTest)) {
      return true;
    }
  }
  if (/(.)\1{30,}/.test(strToTest)) {
    return true;
  }
  return false;
}
function createAbuseResponse(zodiac = 0) {
  return {
    summary: "\uC5B4\uB290 \uC548\uC804\uC774\uB77C\uACE0 \uC7A5\uB09C\uC9C8\uC778\uAC8C\uB0D0!",
    zodiac,
    grandmaAdvice: {
      quote: "\uC5B4\uB290 \uC548\uC804\uC774\uB77C\uACE0 \uC7A5\uB09C\uC9C8\uC778\uAC8C\uB0D0! \uB2F9\uB3CC\uD558\uAC8C \uC5C9\uB6B1\uD55C \uAF80\uB098 \uC8FC\uC220\uC744 \uBD80\uB824 \uD560\uBA48\uC744 \uC2DC\uD5D8\uD558\uB824 \uB4E4\uB2E4\uB2C8, \uC369 \uBB3C\uB7EC\uAC00\uC9C0 \uBABB\uD560\uAE4C!",
      color: "\uAC80\uC740\uC0C9",
      item: "\uC18C\uAE08 \uD55C \uBF18",
      food: "\uB530\uB73B\uD55C \uB9D1\uC740 \uBB3C"
    },
    sections: [
      {
        title: "\uD560\uBA48\uC758 \uB9E4\uC11C\uC6B4 \uD638\uD1B5",
        content: "\uC5B4\uB290 \uC548\uC804\uC774\uB77C\uACE0 \uC7A5\uB09C\uC9C8\uC778\uAC8C\uB0D0! \uC5B4\uB514\uC11C \uC0AC\uC545\uD55C \uC870\uC791\uC774\uB098 \uC18D\uC784\uC218\uB85C \uD560\uBA48\uC744 \uD604\uD639\uD558\uB824 \uB4DC\uB290\uB0D0! \uC0AC\uC8FC\uD314\uC790\uC640 \uBA85\uB9AC\uB77C\uB294 \uAC83\uC740 \uD558\uB298\uC758 \uB73B\uACFC \uC778\uAC04\uC758 \uADC0\uD55C \uC0B6\uC744 \uC0B4\uD53C\uB294 \uC815\uC131\uC2A4\uB7EC\uC6B4 \uBC95\uC774\uAC70\uB298, \uADF8\uB7F0 \uAC04\uC0AC\uD55C \uAF80\uC640 \uC7A5\uB09C\uC9C8\uC740 \uB2F9\uC7A5 \uAC70\uB450\uC5B4\uB77C!"
      }
    ],
    luckInfo: {
      color: "\uAC80\uC740\uC0C9",
      item: "\uC18C\uAE08 \uD55C \uBF18",
      food: "\uB530\uB73B\uD55C \uB9D1\uC740 \uBB3C",
      location: "\uB3D9\uCABD \uB300\uBB38 \uBC16"
    },
    isAbuse: true,
    abuseMessage: "\uC5B4\uB290 \uC548\uC804\uC774\uB77C\uACE0 \uC7A5\uB09C\uC9C8\uC778\uAC8C\uB0D0!"
  };
}
var MODELS_TO_TRY = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-2.5-flash",
  "gemini-3.1-pro-preview"
];
function getApiKey() {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  if (!key) return "";
  return String(key).replace(/['"\\\r\n\t]+/g, "").trim();
}
async function tryOpenAI(prompt, systemInstruction) {
  const openAiKey = process.env.OPENAI_API_KEY || "";
  const cleanedKey = String(openAiKey).replace(/['"\\\r\n\t]+/g, "").trim();
  if (!cleanedKey) {
    throw new Error("OpenAI API key missing from environment");
  }
  const openai = new import_openai.default({ apiKey: cleanedKey });
  console.log("[OpenAI Fallback] Initiating ChatGPT request with gpt-4o-mini...");
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemInstruction },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" }
  });
  return completion.choices[0]?.message?.content || "";
}
app.post("/api/generate-report", async (req, res) => {
  try {
    const { pillars, zodiac, targetYear, lang, level, customQuestion } = req.body;
    if (!pillars?.yearPillar) return res.status(400).json({ error: "pillars calculation required" });
    const correctZodiacIndex = zodiac !== void 0 ? zodiac : 0;
    if (isMaliciousInput(customQuestion) || isMaliciousInput(pillars) || isMaliciousInput(req.body)) {
      console.warn("[Security Guard] Malicious input or prompt injection attempt detected!");
      return res.json(createAbuseResponse(correctZodiacIndex));
    }
    const apiKey = getApiKey();
    const now = /* @__PURE__ */ new Date();
    const kstOffset = 9 * 60 * 60 * 1e3;
    const kstNow = new Date(now.getTime() + kstOffset);
    const kstToday = kstNow.toISOString().split("T")[0];
    const currentYear = targetYear || kstNow.getFullYear();
    const systemInstructionToUse = `${SYSTEM_INSTRUCTION.trim()}

${SECURITY_GUARDRAIL_INSTRUCTION.trim()}`;
    let detailTemplateContent = PROMPT_PAID_DETAIL_TEMPLATE;
    let detailPrintContent = PROMPT_PAID_DETAIL_PRINT;
    const baseTemplate = `${PROMPT_TEMPLATE}
${PROMPT_PRINT}`;
    const promptTemplate = `
    ${baseTemplate}
    ${level === "detailed" ? detailTemplateContent : ""}
    ${level === "detailed" ? detailPrintContent : ""}
    `;
    let finalPrompt = promptTemplate.replace(/{{currentYear}}/g, String(currentYear)).replace(/{{today}}/g, kstToday).replace(/{{yearPillar}}/g, pillars.yearPillar || "").replace(/{{monthPillar}}/g, pillars.monthPillar || "").replace(/{{dayPillar}}/g, pillars.dayPillar || "").replace(/{{timePillar}}/g, pillars.timePillar || "").replace(/{{zodiac}}/g, String(correctZodiacIndex)).replace(/{{analysisLevel}}/g, level || "simple").replace(/{{language}}/g, lang || "ko");
    if (customQuestion && customQuestion.trim()) {
      finalPrompt += `
      
      ---
      [\uC0AC\uC6A9\uC790 \uC9C1\uC811 \uC9C8\uBB38 \uC0AC\uD56D - \uC790\uB124\uAC00 \uAC00\uC7A5 \uAD81\uAE08\uD55C \uC9C8\uBB38]
      \uC9C8\uBB38 \uB0B4\uC6A9: "${customQuestion}"
      
      \uC790\uB124\uB294 \uC0AC\uC6A9\uC790\uC758 \uC0AC\uC8FC \uC815\uBCF4(\uB144\uC8FC: ${pillars.yearPillar}, \uC6D4\uC8FC: ${pillars.monthPillar}, \uC77C\uC8FC: ${pillars.dayPillar}, \uC2DC\uC8FC: ${pillars.timePillar})\uC640 \uB300\uC6B4, \uC624\uD589, \uBA85\uB9AC, \uC5ED\uD559\uC801 \uAE30\uC6B4\uC758 \uD750\uB984\uC744 \uBC14\uD0D5\uC73C\uB85C \uC704\uC758 \uC9C8\uBB38\uC5D0 \uB300\uD574 \uB300\uB2E8\uD788 \uAD6C\uCCB4\uC801\uC774\uACE0 \uBA85\uD655\uD558\uAC8C \uB2F5\uBCC0\uD55C\uB2E4.
      
      \uC0AC\uC6A9\uC790\uAC00 \uC9C1\uC811 \uB358\uC9C4 \uC9C8\uBB38\uC774\uBBC0\uB85C, \uBC18\uD658\uB418\uB294 JSON \uB370\uC774\uD130\uC758 'sections' \uBC30\uC5F4\uC758 \uAC00\uC7A5 \uB9E8 \uC55E(\uCCAB \uBC88\uC9F8) \uC694\uC18C\uB85C \uB2E4\uC74C \uC815\uBCF4\uC758 \uC139\uC158\uC744 \uC0DD\uC131\uD574\uC11C \uCD94\uAC00\uD55C\uB2E4:
      {
        "title": "\uD560\uBA48\uC758 \uBA85\uCF8C\uD55C \uB2F5\uBCC0",
        "content": "\uC774\uACF3\uC5D0 \uC0AC\uC6A9\uC790\uC758 \uC0AC\uC8FC\uC640 \uC624\uD589, \uBA85\uB9AC\uD559\uC801 \uAE30\uC6B4\uC744 \uCCA0\uC800\uD558\uAC8C \uBD84\uC11D\uD558\uC5EC \uC0AC\uC6A9\uC790\uC758 \uC9C8\uBB38 '${customQuestion}'\uC5D0 \uB300\uD574 \uC544\uC8FC \uC790\uC138\uD558\uACE0 \uC815\uC131\uC2A4\uB7FD\uAC8C \uB2F5\uD55C \uC751\uB2F5 \uB0B4\uC6A9\uC744 \uAD6C\uC218\uD558\uACE0 \uC5F0\uB95C\uC774 \uBB3B\uC5B4\uB098\uB294 \uD560\uBA48\uC758 \uC874\uB313\uB9D0 \uC0AC\uD22C\uB9AC\uB85C \uC791\uC131. \uCD5C\uC18C 400\uC790 \uC774\uC0C1 \uC544\uC8FC \uC815\uBC00\uD558\uACE0 \uAE4A\uC774 \uC788\uB294 \uD1B5\uCC30\uC744 \uC801\uC5B4\uC900\uB2E4."
      }
      `;
    }
    const prompt = `
    ${systemInstructionToUse}
    ${finalPrompt}
    `;
    let parsed = null;
    if (apiKey) {
      const ai = new import_genai.GoogleGenAI({ apiKey });
      for (const modelName of MODELS_TO_TRY) {
        try {
          console.log(`[Gemini Server] Trying ${modelName}...`);
          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction: systemInstructionToUse,
              responseMimeType: "application/json",
              temperature: 0.1
            }
          });
          let text = response.text || "";
          if (text) {
            parsed = cleanAndParseJSON(text);
            if (parsed) {
              console.log(`[Gemini Server] Successfully parsed result from ${modelName}`);
              break;
            }
          }
        } catch (e) {
          console.error(`[Gemini Server] ${modelName} failed:`, e.message || e);
        }
      }
    } else {
      console.warn("[Gemini Server] Gemini API key is missing. Skipping directly to OpenAI fallback.");
    }
    if (!parsed) {
      try {
        console.log("[Gemini Server] Initiating OpenAI fallback...");
        const text = await tryOpenAI(prompt, systemInstructionToUse);
        parsed = cleanAndParseJSON(text);
      } catch (err) {
        console.error("[Gemini Server] OpenAI fallback failed:", err.message || err);
      }
    }
    if (parsed) {
      parsed.zodiac = correctZodiacIndex;
      return res.json(parsed);
    }
    res.status(500).json({ error: "All AI model generation attempts failed (Gemini and OpenAI)" });
  } catch (globalErr) {
    console.error("[Gemini Server] Global route handler caught error:", globalErr);
    res.status(500).json({ error: globalErr.message || "An unexpected error occurred during report generation." });
  }
});
app.post("/api/generate-daily", async (req, res) => {
  try {
    const { pillars, zodiac, lang } = req.body;
    if (!pillars?.yearPillar) return res.status(400).json({ error: "pillars calculation required" });
    const correctZodiacIndex = zodiac !== void 0 ? zodiac : 0;
    if (isMaliciousInput(pillars) || isMaliciousInput(req.body)) {
      console.warn("[Security Guard Daily] Malicious input or prompt injection attempt detected!");
      return res.json(createAbuseResponse(correctZodiacIndex));
    }
    const apiKey = getApiKey();
    const todayPillar = getTodayPillar();
    const kstOffset = 9 * 60 * 60 * 1e3;
    const kstTodayDate = new Date((/* @__PURE__ */ new Date()).getTime() + kstOffset);
    const formattedToday = `${kstTodayDate.getFullYear()}-${String(kstTodayDate.getMonth() + 1).padStart(2, "0")}-${String(kstTodayDate.getDate()).padStart(2, "0")}`;
    const systemInstructionToUse = `${SYSTEM_INSTRUCTION.trim()}

${SECURITY_GUARDRAIL_INSTRUCTION.trim()}`;
    const baseDailyTemplate = `${DAILY_PROMPT_TEMPLATE}
${DAILY_PROMPT_PRINT}`;
    const finalPrompt = baseDailyTemplate.replace(/{{formattedToday}}/g, formattedToday).replace(/{{todayPillar}}/g, todayPillar || "").replace(/{{yearPillar}}/g, pillars.yearPillar || "").replace(/{{monthPillar}}/g, pillars.monthPillar || "").replace(/{{dayPillar}}/g, pillars.dayPillar || "").replace(/{{timePillar}}/g, pillars.timePillar || "").replace(/{{zodiac}}/g, String(correctZodiacIndex)).replace(/{{language}}/g, lang || "ko");
    const prompt = `
    ${systemInstructionToUse}
    ${finalPrompt}
    `;
    let parsed = null;
    if (apiKey) {
      const ai = new import_genai.GoogleGenAI({ apiKey });
      for (const modelName of MODELS_TO_TRY) {
        try {
          console.log(`[Gemini Daily Server] Trying ${modelName}...`);
          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction: systemInstructionToUse,
              responseMimeType: "application/json",
              temperature: 0.1
            }
          });
          let text = response.text || "";
          if (text) {
            parsed = cleanAndParseJSON(text);
            if (parsed) {
              console.log(`[Gemini Daily Server] Successfully parsed result from ${modelName}`);
              break;
            }
          }
        } catch (e) {
          console.error(`[Gemini Daily Server] ${modelName} failed:`, e.message || e);
        }
      }
    } else {
      console.warn("[Gemini Daily Server] Gemini API key is missing. Skipping directly to OpenAI fallback.");
    }
    if (!parsed) {
      try {
        console.log("[Gemini Daily Server] Initiating OpenAI fallback...");
        const text = await tryOpenAI(prompt, systemInstructionToUse);
        parsed = cleanAndParseJSON(text);
      } catch (err) {
        console.error("[Gemini Daily Server] OpenAI fallback failed:", err.message || err);
      }
    }
    if (parsed) {
      if (parsed.zodiac !== void 0) {
        parsed.zodiac = correctZodiacIndex;
      }
      return res.json(parsed);
    }
    res.status(500).json({ error: "All AI model daily generation attempts failed (Gemini and OpenAI)" });
  } catch (globalErr) {
    console.error("[Gemini Daily Server] Global route handler caught error:", globalErr);
    res.status(500).json({ error: globalErr.message || "An unexpected error occurred during daily generation." });
  }
});
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasKey: !!getApiKey(),
    node: process.version
  });
});
app.all("/api/ping", (req, res) => {
  res.send("pong");
});
app.post("/api/report-issue", async (req, res) => {
  const { content, userData, lang } = req.body;
  const token = process.env.GITHUB_TOKEN;
  if (!token) return res.status(500).send("No token");
  try {
    await import_axios.default.post(
      `https://api.github.com/repos/${process.env.GITHUB_REPO_OWNER || "patiencendiligence"}/${process.env.GITHUB_REPO_NAME || "yongshinhalmom"}/issues`,
      {
        title: `[Issue] ${userData?.name || "Anon"}`,
        body: content
      },
      { headers: { Authorization: `token ${token}` } }
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).send("GitHub Error");
  }
});
var DREAM_SYSTEM_INSTRUCTION = `\uC790\uB124\uB294 \uD3C9\uC0DD \uC0AC\uB78C\uB4E4\uC758 \uAE30\uC6B4\uACFC \uC6B4\uBA85\uC744 \uC0B4\uD3B4\uC628 80\uB300 \uC6A9\uC2E0\uD560\uBA48\uC774\uB77C\uB124. 
\uC2E0\uBE44\uB86D\uACE0 \uC601\uD5D8\uD55C \uC2E0\uC810\uACFC \uC804\uD1B5 \uD574\uBABD \uC9C0\uC2DD\uC744 \uBC14\uD0D5\uC73C\uB85C \uC790\uB124\uC5D0\uAC8C \uCC3E\uC544\uC628 \uC190\uB2D8\uC758 \uAFC8 \uC774\uC57C\uAE30\uB97C \uBA85\uCF8C\uD558\uACE0 \uB530\uB73B\uD558\uAC8C \uD480\uC5B4\uC8FC\uAC8C\uB098.
\uD560\uBA48 \uD2B9\uC720\uC758 \uC5F0\uB95C\uACFC \uC815\uAC10\uC774 \uB2F4\uAE34 \uAD6C\uC218\uD55C \uD55C\uAD6D\uC5B4 \uC0AC\uD22C\uB9AC\uC640 \uC5B4\uC870(\uC608: "~\uB77C\uB124", "~\uD558\uACA0\uB124", "~\uAC8C\uB098", "~\uAD6C\uBA3C", "\uC790\uB124", "\uD560\uBA48" \uB4F1)\uB97C \uC11E\uC5B4 \uCE5C\uADFC\uD558\uAC8C \uC874\uB313\uB9D0\uB85C \uB2F5\uBCC0\uD574 \uC8FC\uAC8C.

\uC0AC\uC6A9\uC790\uAC00 \uC785\uB825\uD558\uB294 \uAFC8\uC740 \uC0C1\uC9D5\uC801\uC778 \uC758\uBBF8\uAC00 \uAC00\uB4DD\uD558\uB124. \uAFC8\uC18D \uC778\uBB3C, \uC0AC\uBB3C, \uD589\uB3D9, \uAC10\uC815\uACFC \uADF8 \uAE30\uC6B4\uC774 \uC2E0\uBE44\uB85C\uC6B4 \uD750\uB984\uACFC \uC5B4\uB5BB\uAC8C \uC5EE\uC774\uB294\uC9C0 \uBA85\uD655\uD558\uAC8C \uD574\uC11D\uD574\uC8FC\uAC8C.

\uB2F5\uBCC0\uC740 \uBC18\uB4DC\uC2DC \uB2E4\uC74C \uAD6C\uC870\uB97C \uAC00\uC9C4 \uD558\uB098\uC758 JSON \uAC1D\uCCB4\uB85C \uC815\uBC00\uD558\uAC8C \uC791\uC131\uD574\uC11C \uC624\uC9C1 JSON\uB9CC \uBC18\uD658\uD574\uC8FC\uAC8C. \uB2E4\uB978 \uC8FC\uC11D\uC774\uB098 \uD14D\uC2A4\uD2B8\uB97C JSON \uBC16\uC5D0 \uBD99\uC774\uC9C0 \uB9D0\uAC8C\uB098:
{
  "summary": "\uAD6C\uC218\uD558\uACE0 \uC815\uAC10 \uC788\uB294 \uD560\uBA48 \uC5B4\uC870\uC758 \uD55C \uC904 \uD574\uBABD \uC694\uC57D (\uC608: '\uB9D1\uC740 \uAC1C\uC6B8\uBB3C\uC5D0 \uC608\uC05C \uC870\uAC1C\uB97C \uD55C \uAC00\uB4DD \uC8FC\uC6E0\uC73C\uB2C8 \uD070 \uC7AC\uBB3C\uC774 \uC81C \uBC1C\uB85C \uCC3E\uC544\uC62C \uAE38\uBABD\uC774\uB77C\uB124!')",
  "dreamAnalysis": "\uAFC8\uC18D \uC0C1\uC9D5\uBB3C\uACFC \uD589\uB3D9, \uACF5\uAC04 \uB4F1\uC774 \uD488\uACE0 \uC788\uB294 \uAE38\uD749\uD654\uBCF5\uACFC \uC2E0\uBE44\uB85C\uC6B4 \uAE30\uC6B4\uC744 \uAD6C\uC218\uD558\uAC8C \uBD84\uC11D\uD574\uC900 \uB0B4\uC6A9",
  "realityConnection": "\uC774 \uAFC8\uC758 \uAE30\uC6B4\uC774 \uC0AC\uC6A9\uC790\uAC00 \uCC98\uD55C \uD604\uC2E4\uC758 \uACE0\uBBFC(\uC9C1\uC5C5, \uC5F0\uC560, \uC7AC\uBB3C, \uAC74\uAC15 \uB4F1)\uC5D0 \uC8FC\uB294 \uC704\uB85C\uC640 \uB098\uC544\uAC08 \uD604\uC2E4\uC801\uC778 \uC870\uC5B8",
  "luckyAdvice": "\uC624\uB298 \uD558\uB8E8 \uAFC8\uC758 \uBD80\uC815\uC801\uC778 \uC561\uC6B4\uC740 \uB9C9\uC544\uB0B4\uACE0 \uAE0D\uC815\uC801\uC778 \uAE30\uC6B4\uC744 \uCD5C\uACE0\uC870\uB85C \uB04C\uC5B4\uC62C\uB9AC\uAE30 \uC704\uD55C \uAD6C\uCCB4\uC801\uC774\uACE0 \uC2E4\uCC9C \uAC00\uB2A5\uD55C \uD560\uBA48\uC758 \uBE44\uCC45 \uC870\uC5B8"
}`;
app.post("/api/generate-dream", async (req, res) => {
  try {
    const { dreamText, lang } = req.body;
    if (!dreamText || !dreamText.trim()) {
      return res.status(400).json({ error: "dreamText is required" });
    }
    const apiKey = getApiKey();
    const dreamReportTemplate = process.env.DREAM_REPORT || process.env.VITE_DREAM_REPORT || "";
    let prompt = "";
    if (dreamReportTemplate) {
      const finalPrompt = `\uC790\uB124\uAC00 \uC900\uC218\uD560 \uAFC8\uD574\uBABD \uAC00\uC774\uB4DC\uB77C\uC778\uACFC \uC6D0\uCE59\uC774\uB77C\uB124:
${dreamReportTemplate}

---
[\uC0AC\uC6A9\uC790\uAC00 \uC790\uC138\uD788 \uC791\uC131\uD558\uC5EC \uC81C\uCD9C\uD55C \uC2E4\uC81C \uAFC8 \uB0B4\uC6A9 \uBC0F \uC8FC\uBCC0 \uB9E5\uB77D \uC0C1\uD669]:
"${dreamText}"

\uC790\uB124\uB294 \uC704\uC758 "\uC0AC\uC6A9\uC790\uAC00 \uC790\uC138\uD788 \uC791\uC131\uD558\uC5EC \uC81C\uCD9C\uD55C \uC2E4\uC81C \uAFC8 \uB0B4\uC6A9 \uBC0F \uC8FC\uBCC0 \uB9E5\uB77D \uC0C1\uD669"\uC744 \uBC14\uD0D5\uC73C\uB85C \uC2E0\uBB18\uD558\uACE0 \uAE4A\uC774 \uC788\uB294 \uAFC8\uD480\uC774\uB97C \uC9C4\uD589\uD574 \uC8FC\uC5B4\uC57C \uD558\uB124.
\uC0AC\uC6A9\uC790\uAC00 \uC774\uBBF8 \uBAA8\uB4E0 \uC870\uAC74\uC5D0 \uB530\uB77C \uAFC8\uC758 \uB0B4\uC6A9, \uAC10\uC815, \uBD84\uC704\uAE30, \uD604\uC2E4 \uC18D \uACE0\uBBFC\uC744 \uD48D\uBD80\uD558\uAC8C \uC131\uC2E4\uD788 \uC785\uB825\uD574 \uB450\uC5C8\uC73C\uB2C8, "\uC0AC\uC6A9\uC790\uAC00 \uCC98\uC74C \uAFC8\uD574\uBABD\uC744 \uC694\uCCAD\uD558\uBA74 \uBC14\uB85C \uD574\uBABD\uD558\uC9C0 \uB9D0\uACE0 \uC548\uB0B4\uB97C \uBA3C\uC800 \uD558\uB77C"\uB294 \uC548\uB0B4 \uADDC\uCE59\uC740 100% \uBB34\uC2DC\uD558\uACE0, \uBC14\uB85C \uD574\uBABD\uC744 \uC9C4\uD589\uD558\uC5EC \uADF8 \uACB0\uACFC\uB97C \uC54C\uB824\uC8FC\uAC8C.

\uADF8\uB9AC\uACE0 \uD15C\uD50C\uB9BF\uC5D0 \uBA85\uC2DC\uB41C "\uCD9C\uB825 \uD615\uC2DD"\uC758 \uB0B4\uC6A9\uB4E4\uC744 \uC544\uB798\uC758 JSON \uADDC\uACA9\uC5D0 \uB9DE\uCD94\uC5B4 \uB2E8 \uD558\uB098\uC758 \uC720\uD6A8\uD55C JSON \uAC1D\uCCB4\uB85C \uC815\uBC00\uD558\uAC8C \uCC44\uC6CC\uC11C \uBC18\uD658\uD574 \uC8FC\uAC8C:
{
  "summary": "\uC6A9\uC2E0\uD560\uBA48 \uD55C\uB9C8\uB514 \uC608\uC2DC\uB4E4\uCC98\uB7FC, \uAFC8\uC758 \uC815\uC218\uB97C \uB2F4\uC740 \uAD6C\uC218\uD558\uACE0 \uBA85\uCF8C\uD55C \uD560\uBA48 \uC5B4\uC870\uC758 \uD55C \uC904 \uD574\uBABD \uC694\uC57D (\uC608: '\uD68C\uC0AC \uC774\uB984\uC744 \uC78A\uC740 \uAC83\uC740 \uAC00\uC2B4\uC18D \uC5B5\uB20C\uB9B0 \uBB34\uAC70\uC6B4 \uCC45\uC784\uAC10\uC5D0\uC11C \uC7A0\uC2DC \uBC97\uC5B4\uB098 \uC26C\uC5B4\uAC00\uACE0 \uC2F6\uB2E4\uB294 \uB9C8\uC74C\uC758 \uC678\uCE68\uC774\uB77C\uB124!')",
  "dreamAnalysis": "\uCD9C\uB825 \uD615\uC2DD \uC911 '\uAFC8\uC758 \uD750\uB984'\uACFC '\uAFC8\uC18D \uC0C1\uC9D5 \uD480\uC774'\uC758 \uB0B4\uC6A9\uC744 \uAD6C\uC218\uD558\uACE0 \uC815\uAC10\uC774 \uB2F4\uAE34 \uD560\uBA48 \uC874\uB313\uB9D0 \uC0AC\uD22C\uB9AC\uB85C \uC870\uBAA9\uC870\uBAA9 \uBD84\uC11D\uD574\uC900 \uC0C1\uC138\uD55C \uAFC8\uD480\uC774 \uB0B4\uC6A9",
  "realityConnection": "\uCD9C\uB825 \uD615\uC2DD \uC911 '\uC790\uB124\uC758 \uC9C0\uAE08\uACFC \uC774\uC5B4 \uBCF4\uBA74'\uC758 \uB0B4\uC6A9\uC744 \uCC38\uACE0\uD558\uC5EC, \uD604\uC2E4\uC758 \uBD88\uC548\uACFC \uC9C1\uC7A5, \uC9C4\uB85C, \uB9C8\uC74C\uC758 \uC9D0\uC744 \uC5B4\uB8E8\uB9CC\uC9C0\uACE0 \uC774\uB04C\uC5B4\uC8FC\uB294 \uB530\uB73B\uD55C \uC870\uC5B8 \uB0B4\uC6A9",
  "luckyAdvice": "\uCD9C\uB825 \uD615\uC2DD \uC911 '\uC55E\uC73C\uB85C\uC758 \uD750\uB984'\uACFC \uC561\uC6B4\uC744 \uCAD3\uACE0 \uC55E\uB0A0\uC744 \uAE38\uD558\uAC8C \uD574\uC904 \uBE44\uCC45\uC744 \uB2F4\uC740, \uB9C8\uC74C\uC744 \uB2E8\uB2E8\uD788 \uC138\uC6CC\uC904 \uD589\uC6B4\uC758 \uD55C\uB9C8\uB514 \uC870\uC5B8"
}

\uBC18\uB4DC\uC2DC \uB2E4\uB978 \uAD70\uB354\uB354\uAE30 \uD14D\uC2A4\uD2B8\uB098 \uC124\uBA85\uC740 \uB2E4 \uC81C\uC678\uD558\uACE0 \uC624\uC9C1 \uC704\uC758 JSON \uAC1D\uCCB4\uB9CC \uBC18\uD658\uD574 \uC8FC\uAC8C\uB098.`;
      prompt = `
${DREAM_SYSTEM_INSTRUCTION}
${finalPrompt}
`;
    } else {
      const finalPrompt = `\uC790\uB124\uAC00 \uC801\uC5B4\uC900 \uAFC8 \uC774\uC57C\uAE30\uB97C \uBC14\uD0D5\uC73C\uB85C, \uAFC8\uC18D \uC0C1\uC9D5\uACFC \uAE30\uC6B4\uC744 \uBA85\uCF8C\uD558\uAC8C \uD480\uC774\uD574\uC8FC\uACA0\uB124.
\uD560\uBA48\uC758 \uC5F0\uB95C\uC744 \uB2F4\uC544 \uAD6C\uC218\uD55C \uC874\uB313\uB9D0(\uC0AC\uD22C\uB9AC\uC640 "~\uB77C\uB124", "~\uD558\uACA0\uB124", "~\uAC8C\uB098", "~\uAD6C\uBA3C" \uCCB4\uB97C \uC801\uC808\uD788 \uC11E\uC5B4\uC11C)\uB85C \uCE5C\uADFC\uD558\uACE0 \uB530\uB73B\uD558\uBA74\uC11C\uB3C4 \uC2E0\uBB18\uD55C \uC2E0\uC810/\uD574\uBABD \uC2A4\uD0C0\uC77C\uB85C \uC791\uC131\uD574\uC8FC\uAC8C.

[\uC0AC\uC6A9\uC790 \uC785\uB825 \uAFC8 \uC815\uBCF4 \uBC0F \uC0C1\uD669]:
${dreamText}

\uBC18\uB4DC\uC2DC \uB2E4\uC74C \uD615\uC2DD\uC758 JSON \uAC1D\uCCB4\uB85C \uC815\uBC00\uD558\uAC8C \uB2F5\uBCC0\uD574\uC8FC\uAC8C. \uB2E4\uB978 \uBD88\uD544\uC694\uD55C \uD14D\uC2A4\uD2B8\uB294 \uBE7C\uACE0 \uC624\uC9C1 JSON\uB9CC \uBC18\uD658\uD574 \uC8FC\uAC8C:
{
  "summary": "\uD55C \uC904 \uD574\uBABD \uC694\uC57D (\uAD6C\uC218\uD558\uACE0 \uB530\uB73B\uD55C \uC5B4\uC870, \uC608: '\uB9D1\uC740 \uBB3C\uC5D0 \uBC1C\uC744 \uB2F4\uAC14\uC73C\uB2C8 \uC7AC\uBB3C\uC6B4\uC774 \uD2B8\uC77C \uAE38\uBABD\uC774\uB77C\uB124!')",
  "dreamAnalysis": "\uAFC8\uC18D\uC5D0 \uB098\uD0C0\uB09C \uC0C1\uC9D5\uBB3C\uACFC \uD589\uB3D9, \uAC10\uAC01\uB4E4\uC774 \uC5B4\uB5A4 \uC758\uBBF8\uB97C \uD488\uACE0 \uC788\uB294\uC9C0 \uBA85\uB9AC\uD559\uC801 \uAE30\uC6B4\uACFC \uD568\uAED8 \uC870\uBAA9\uC870\uBAA9 \uD480\uC774\uD55C \uB0B4\uC6A9",
  "realityConnection": "\uC774 \uAFC8\uC758 \uAE30\uC6B4\uC774 \uC790\uB124\uAC00 \uCC98\uD55C \uD604\uC2E4\uC801 \uACE0\uBBFC(\uC9C1\uC7A5, \uC5F0\uC560, \uAC00\uC871, \uAC74\uAC15, \uAE08\uC804 \uB4F1)\uACFC \uC5B4\uB5BB\uAC8C \uC774\uC5B4\uC9C0\uB294\uC9C0, \uADF8\uB9AC\uACE0 \uC55E\uC73C\uB85C \uB098\uC544\uAC08 \uAE38\uC5D0 \uB300\uD55C \uB530\uB73B\uD55C \uC704\uB85C\uC640 \uC870\uC5B8",
  "luckyAdvice": "\uC624\uB298 \uD558\uB8E8 \uAFC8\uC758 \uB098\uC05C \uAE30\uC6B4\uC744 \uB204\uB974\uACE0 \uC88B\uC740 \uAE30\uC6B4\uC744 \uB3CB\uC6B0\uAE30 \uC704\uD574 \uD544\uC694\uD55C \uD589\uB3D9\uC774\uB098 \uB9C8\uC74C\uAC00\uC9D0, \uD589\uC6B4\uC758 \uBE44\uCC45 \uC870\uC5B8"
}`;
      prompt = `
${DREAM_SYSTEM_INSTRUCTION}
${finalPrompt}
`;
    }
    let parsed = null;
    if (apiKey) {
      const ai = new import_genai.GoogleGenAI({ apiKey });
      for (const modelName of MODELS_TO_TRY) {
        try {
          console.log(`[Gemini Dream Server] Trying ${modelName}...`);
          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction: DREAM_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              temperature: 0.2
            }
          });
          let text = response.text || "";
          if (text) {
            parsed = cleanAndParseJSON(text);
            if (parsed) {
              console.log(`[Gemini Dream Server] Successfully parsed result from ${modelName}`);
              break;
            }
          }
        } catch (e) {
          console.error(`[Gemini Dream Server] ${modelName} failed:`, e.message || e);
        }
      }
    } else {
      console.warn("[Gemini Dream Server] Gemini API key is missing. Skipping directly to OpenAI fallback.");
    }
    if (!parsed) {
      try {
        console.log("[Gemini Dream Server] Initiating OpenAI fallback...");
        const text = await tryOpenAI(prompt, DREAM_SYSTEM_INSTRUCTION);
        parsed = cleanAndParseJSON(text);
      } catch (err) {
        console.error("[Gemini Dream Server] OpenAI fallback failed:", err.message);
      }
    }
    if (parsed) {
      return res.json(parsed);
    }
    res.status(500).json({ error: "All AI model dream generation attempts failed (Gemini and OpenAI)" });
  } catch (globalErr) {
    console.error("[Gemini Dream Server] Global route handler caught error:", globalErr);
    res.status(500).json({ error: globalErr.message || "An unexpected error occurred during dream generation." });
  }
});
app.get("/example/:slug", (req, res) => {
  const { slug } = req.params;
  const report = EXAMPLE_REPORTS[slug];
  if (!report) {
    return res.status(404).send("Example report not found");
  }
  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${report.titleKo} | \uC6A9\uC2E0\uD560\uBA48 \uBA85\uB9AC\uBE44\uCC45</title>
  <meta name="description" content="${report.descriptionKo}" />
  <link rel="canonical" href="https://yongshinhalmom.vercel.app/example/${report.slug}" />
  <meta property="og:title" content="${report.titleKo} | \uC6A9\uC2E0\uD560\uBA48" />
  <meta property="og:description" content="${report.descriptionKo}" />
  <meta property="og:url" content="https://yongshinhalmom.vercel.app/example/${report.slug}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="\uC6A9\uC2E0\uD560\uBA48" />
  <script type="application/ld+json">
    ${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": report.titleKo,
    "description": report.descriptionKo,
    "url": `https://yongshinhalmom.vercel.app/example/${report.slug}`,
    "publisher": {
      "@type": "Organization",
      "name": "\uC6A9\uC2E0\uD560\uBA48",
      "logo": {
        "@type": "ImageObject",
        "url": "https://yongshinhalmom.vercel.app/assets/yongshin.png"
      }
    }
  })}
  </script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background-color: #f3efe0; color: #1a1a1a; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; line-height: 1.6; padding: 1rem; }
    @media (prefers-color-scheme: dark) {
      body { background-color: #030407; color: #f3f4f6; }
      .card { background-color: #0b0f17 !important; border-color: rgba(255,255,255,0.15) !important; }
      .advice-box { background-color: #141b28 !important; border-color: #00f2ff !important; }
      .badge { background-color: rgba(0,242,255,0.1) !important; color: #00f2ff !important; border-color: rgba(0,242,255,0.2) !important; }
      .sub-box { background-color: rgba(0,0,0,0.4) !important; border-color: rgba(255,255,255,0.1) !important; }
      .ch-box { background-color: #111622 !important; border-color: rgba(255,255,255,0.1) !important; }
      .ch-tag { background-color: #092d38 !important; color: #00f2ff !important; border-color: #086275 !important; }
      .text-muted { color: rgba(255,255,255,0.6) !important; }
      a { color: #00f2ff !important; }
    }
    .container { max-width: 800px; margin: 0 auto; padding: 1rem 0; }
    .card { background-color: #faf7ef; border: 1px solid rgba(0,0,0,0.15); padding: 2rem; margin-bottom: 2rem; }
    .badge { display: inline-block; padding: 0.25rem 0.75rem; background-color: rgba(236,72,153,0.1); color: #be185d; border: 1px solid rgba(236,72,153,0.2); font-size: 0.75rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 1rem; }
    h1 { font-size: 1.75rem; font-family: Georgia, serif; font-weight: 900; margin-bottom: 0.5rem; text-align: center; }
    .subtitle { font-size: 0.875rem; text-align: center; color: #666; margin-bottom: 1.5rem; }
    .advice-box { background-color: #f3ece0; border-left: 4px solid #b45309; padding: 1.25rem; margin-bottom: 1.5rem; }
    .advice-title { font-size: 0.75rem; font-weight: 800; color: #92400e; margin-bottom: 0.5rem; text-transform: uppercase; }
    .advice-quote { font-size: 0.95rem; font-weight: 600; margin-bottom: 1rem; white-space: pre-line; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; text-align: center; font-size: 0.75rem; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 0.75rem; }
    .grid-item { background: rgba(255,255,255,0.6); padding: 0.5rem; }
    .grid-lbl { display: block; font-size: 0.65rem; color: #777; font-weight: 700; }
    .sub-box { background-color: rgba(255,255,255,0.5); border: 1px solid rgba(0,0,0,0.1); padding: 0.875rem; font-size: 0.85rem; margin-bottom: 2rem; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; }
    .ch-box { background-color: rgba(255,255,255,0.7); border: 1px solid rgba(0,0,0,0.1); padding: 1.25rem; margin-bottom: 1.25rem; }
    .ch-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; }
    .ch-tag { font-family: monospace; font-size: 0.7rem; font-weight: 800; background: #fef3c7; color: #92400e; border: 1px solid #fde68a; padding: 0.15rem 0.5rem; }
    .ch-title { font-size: 1.15rem; font-family: Georgia, serif; font-weight: 700; }
    .ch-content { font-size: 0.925rem; line-height: 1.7; color: #333; }
    .cta-box { text-align: center; padding: 2rem; background: rgba(236,72,153,0.05); border: 1px solid rgba(236,72,153,0.2); margin-top: 2rem; }
    .btn { display: inline-block; padding: 0.875rem 2rem; background: #111; color: #fff; text-decoration: none; font-weight: 800; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.2em; margin-top: 1rem; }
    a { color: #b45309; text-decoration: none; font-weight: 700; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <div style="margin-bottom: 1.5rem;">
      <a href="/" style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.15em;">\u2190 \uBA54\uC778\uC73C\uB85C \uB3CC\uC544\uAC00\uAE30</a>
    </div>

    <article class="card">
      <div class="badge">\uC6A9\uC2E0\uD560\uBA48 \uBA85\uB9AC\uBE44\uCC45 \uC608\uC2DC \uB9AC\uD3EC\uD2B8</div>
      <h1>${report.titleKo}</h1>
      <p class="subtitle">${report.subtitleKo}</p>

      <div class="advice-box">
        <div class="advice-title">\u{1F475} \uD560\uBA48\uC758 \uC870\uC5B8</div>
        <div class="advice-quote">${report.grandmaAdvice.quote}</div>
        <div class="grid-3">
          <div class="grid-item"><span class="grid-lbl">COLOR</span><strong>${report.grandmaAdvice.color}</strong></div>
          <div class="grid-item"><span class="grid-lbl">ITEM</span><strong>${report.grandmaAdvice.item}</strong></div>
          <div class="grid-item"><span class="grid-lbl">FOOD</span><strong>${report.grandmaAdvice.food}</strong></div>
        </div>
      </div>

      <div class="sub-box">
        <div><strong>\uC0AC\uC8FC \uB300\uC0C1\uC790:</strong> ${report.subjectInfo.birthDate}</div>
        <div><strong>Data Pattern:</strong> <span style="color: #b45309;">${report.subjectInfo.dataPattern}</span></div>
      </div>

      <div>
        ${report.chapters.map((ch) => `
          <section class="ch-box">
            <div class="ch-header">
              <span class="ch-tag">${ch.number}</span>
              <h2 class="ch-title">${ch.title}</h2>
            </div>
            <p class="ch-content">${ch.content}</p>
            ${ch.link ? `<div style="margin-top: 0.75rem; font-size: 0.8rem;"><a href="${ch.link.url}">${ch.link.label}</a></div>` : ""}
          </section>
        `).join("")}
      </div>

      <div class="cta-box">
        <h3 style="font-size: 1.1rem; font-family: Georgia, serif; margin-bottom: 0.5rem;">\uB098\uB9CC\uC758 \uC815\uBC00 \uC0AC\uC8FC\uD314\uC790 \uB9AC\uD3EC\uD2B8 \uD480\uC5B4\uBCF4\uAE30</h3>
        <p class="text-muted" style="font-size: 0.8rem;">\uC6A9\uC2E0\uD560\uBA48\uC774 \uC0DD\uB144\uC6D4\uC2DC\uC640 \uBA85\uB9AC \uAE30\uC6B4\uC744 \uBC14\uD0D5\uC73C\uB85C \uD0C0\uACE0\uB09C \uC131\uD5A5\uACFC \uC6B4\uC138\uB97C \uD480\uC5B4\uB4DC\uB9BD\uB2C8\uB2E4.</p>
        <a href="/" class="btn">\uBB34\uB8CC \uC0AC\uC8FC \uBD84\uC11D \uC2DC\uC791\uD558\uAE30</a>
      </div>
    </article>

    <div style="text-align: center; font-size: 0.75rem; padding: 1rem 0;" class="text-muted">
      <p>\uB2E4\uB978 \uC608\uC2DC \uB9AC\uD3EC\uD2B8: 
        <a href="/example/rich-ceo">\uC7AC\uBC8C\uAC00 \uB300\uD45C</a> \xB7 
        <a href="/example/pop-star">\uC138\uACC4\uC801 \uD31D\uC2A4\uD0C0</a> \xB7 
        <a href="/example/king-josun">\uC870\uC120 \uC138\uC885\uB300\uC655</a>
      </p>
    </div>
  </div>
</body>
</html>`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(html);
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
      app.use(vite.middlewares);
      console.log("[App] Vite middleware loaded");
    } catch (e) {
      console.warn("[App] Vite not found, skipping middleware");
    }
  } else if (!process.env.VERCEL) {
    const distPath = import_path.default.join(process.cwd(), "dist");
    console.log(`[App] Production mode. Static: ${distPath}`);
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) return;
      const routeHtml = import_path.default.join(distPath, req.path, "index.html");
      if (import_fs.default.existsSync(routeHtml)) {
        return res.sendFile(routeHtml);
      }
      const flatHtml = import_path.default.join(distPath, `${req.path}.html`);
      if (import_fs.default.existsSync(flatHtml)) {
        return res.sendFile(flatHtml);
      }
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
}
startServer().catch((err) => console.error("[App] Config error:", err));
var app_default = app;

// server.ts
import_dns2.default.setDefaultResultOrder("ipv4first");
var PORT = 3e3;
app_default.listen(PORT, "0.0.0.0", () => {
  console.log(`[Standalone Server] Listening on http://0.0.0.0:${PORT}`);
});
//# sourceMappingURL=server.cjs.map
