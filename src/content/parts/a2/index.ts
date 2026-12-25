import type { LessonParts } from "../../types";
import banDaTung from "./ban-da-tung";
import baoNhieu from "./bao-nhieu";
import cuaAi from "./cua-ai";
import daPhaiVaKhongThe from "./da-phai-va-khong-the";
import dieuKienLoai0Va1 from "./dieu-kien-loai-0-va-1";
import duDoanTuongLai from "./du-doan-tuong-lai";
import goiDienThoai from "./goi-dien-thoai";
import hoiDuongVaDiLai from "./hoi-duong-va-di-lai";
import homQuaBanLamGi from "./hom-qua-ban-lam-gi";
import keHoachCuoiTuan from "./ke-hoach-cuoi-tuan";
import kyNghiCuaToi from "./ky-nghi-cua-toi";
import loiMoiVaDeNghi from "./loi-moi-va-de-nghi";
import ngayXuaToiTung from "./ngay-xua-toi-tung";
import quaKhuTiepDien from "./qua-khu-tiep-dien";
import quaVaKhongDu from "./qua-va-khong-du";
import quickHayQuickly from "./quick-hay-quickly";
import soSanhVaMuaSam from "./so-sanh-va-mua-sam";
import sucKhoeVaLoiKhuyen from "./suc-khoe-va-loi-khuyen";
import tieuSu from "./tieu-su";
import toiCungVay from "./toi-cung-vay";
import vuaMoiDaChua from "./vua-moi-da-chua";

/** What the short sessions of the A2 lessons need on top of the lessons, by lesson. */
export const PARTS_A2: Record<string, LessonParts> = {
  "hom-qua-ban-lam-gi": homQuaBanLamGi,
  "ky-nghi-cua-toi": kyNghiCuaToi,
  "ngay-xua-toi-tung": ngayXuaToiTung,
  "qua-khu-tiep-dien": quaKhuTiepDien,
  "tieu-su": tieuSu,
  "ke-hoach-cuoi-tuan": keHoachCuoiTuan,
  "du-doan-tuong-lai": duDoanTuongLai,
  "dieu-kien-loai-0-va-1": dieuKienLoai0Va1,
  "loi-moi-va-de-nghi": loiMoiVaDeNghi,
  "goi-dien-thoai": goiDienThoai,
  "so-sanh-va-mua-sam": soSanhVaMuaSam,
  "bao-nhieu": baoNhieu,
  "qua-va-khong-du": quaVaKhongDu,
  "cua-ai": cuaAi,
  "toi-cung-vay": toiCungVay,
  "quick-hay-quickly": quickHayQuickly,
  "hoi-duong-va-di-lai": hoiDuongVaDiLai,
  "suc-khoe-va-loi-khuyen": sucKhoeVaLoiKhuyen,
  "da-phai-va-khong-the": daPhaiVaKhongThe,
  "ban-da-tung": banDaTung,
  "vua-moi-da-chua": vuaMoiDaChua,
};
