import type { LessonParts } from "../types";
import chaoHoiVaGioiThieu from "./a1/chao-hoi-va-gioi-thieu";
import cuoiTuanVuaRoi from "./a1/cuoi-tuan-vua-roi";
import dangLamGi from "./a1/dang-lam-gi";
import danhVanTenVaDienMauDon from "./a1/danh-van-ten-va-dien-mau-don";
import doAnVaGoiMon from "./a1/do-an-va-goi-mon";
import giaDinhCuaToi from "./a1/gia-dinh-cua-toi";
import giaDinhVaDoVat from "./a1/gia-dinh-va-do-vat";
import hoiDapHangNgay from "./a1/hoi-dap-hang-ngay";
import moTaNguoi from "./a1/mo-ta-nguoi";
import moiRuVaDapLoi from "./a1/moi-ru-va-dap-loi";
import motNgayCuaToi from "./a1/mot-ngay-cua-toi";
import muaSamVaMauSac from "./a1/mua-sam-va-mau-sac";
import muaVeVaDiLai from "./a1/mua-ve-va-di-lai";
import ngheNghiepVaQuocTich from "./a1/nghe-nghiep-va-quoc-tich";
import nhaVaNoiChon from "./a1/nha-va-noi-chon";
import nhoGiupVaKhiKhongKhoe from "./a1/nho-giup-va-khi-khong-khoe";
import noiYVaLyDo from "./a1/noi-y-va-ly-do";
import soThich from "./a1/so-thich";
import soTuoiVaSoDienThoai from "./a1/so-tuoi-va-so-dien-thoai";
import thanhPhoCuaToi from "./a1/thanh-pho-cua-toi";
import thoiGianVaLichHen from "./a1/thoi-gian-va-lich-hen";
import toiCoThe from "./a1/toi-co-the";
import { PARTS_A2 } from "./a2";
import { PARTS_B1 } from "./b1";
import { PARTS_B2 } from "./b2";
import { PARTS_C1 } from "./c1";
import { PARTS_IPA } from "./phat-am";

/*
 * What the short sessions of a lesson need on top of the lesson (see lib/parts): by course and lesson. A lesson that is
 * here is learned in quick practice part by part: its words, its conversation, real people or its exercises, its reading
 * text, the learner's own words. The others are practised as they always were.
 */
export const LESSON_PARTS: Record<string, Record<string, LessonParts>> = {
  "tieng-anh-a1": {
    "chao-hoi-va-gioi-thieu": chaoHoiVaGioiThieu,
    "gia-dinh-va-do-vat": giaDinhVaDoVat,
    "gia-dinh-cua-toi": giaDinhCuaToi,
    "so-tuoi-va-so-dien-thoai": soTuoiVaSoDienThoai,
    "nghe-nghiep-va-quoc-tich": ngheNghiepVaQuocTich,
    "danh-van-ten-va-dien-mau-don": danhVanTenVaDienMauDon,
    "mot-ngay-cua-toi": motNgayCuaToi,
    "thoi-gian-va-lich-hen": thoiGianVaLichHen,
    "so-thich": soThich,
    "hoi-dap-hang-ngay": hoiDapHangNgay,
    "moi-ru-va-dap-loi": moiRuVaDapLoi,
    "noi-y-va-ly-do": noiYVaLyDo,
    "do-an-va-goi-mon": doAnVaGoiMon,
    "mua-sam-va-mau-sac": muaSamVaMauSac,
    "toi-co-the": toiCoThe,
    "mo-ta-nguoi": moTaNguoi,
    "nho-giup-va-khi-khong-khoe": nhoGiupVaKhiKhongKhoe,
    "nha-va-noi-chon": nhaVaNoiChon,
    "thanh-pho-cua-toi": thanhPhoCuaToi,
    "dang-lam-gi": dangLamGi,
    "mua-ve-va-di-lai": muaVeVaDiLai,
    "cuoi-tuan-vua-roi": cuoiTuanVuaRoi,
  },
  "tieng-anh-a2": PARTS_A2,
  "tieng-anh-b1": PARTS_B1,
  "tieng-anh-b2": PARTS_B2,
  "tieng-anh-c1": PARTS_C1,
  "phat-am-ipa": PARTS_IPA,
};
