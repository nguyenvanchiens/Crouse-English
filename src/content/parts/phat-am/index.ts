import type { LessonParts } from "../../types";
import amCuoi from "./am-cuoi";
import duoiSVaEd from "./duoi-s-va-ed";
import lamQuenBangIpa from "./lam-quen-bang-ipa";
import nguyenAmDoi from "./nguyen-am-doi";
import nguyenAmNganVaDai from "./nguyen-am-ngan-va-dai";
import nhanCauNoiAmNguDieu from "./nhan-cau-noi-am-ngu-dieu";
import nhungAmNguoiVietHayLan from "./nhung-am-nguoi-viet-hay-lan";
import noiAmVaGiamAm from "./noi-am-va-giam-am";
import phuAmHuuThanhVoThanh from "./phu-am-huu-thanh-vo-thanh";
import trongAmTu from "./trong-am-tu";

/** What the short sessions of the pronunciation lessons need on top of the lessons, by lesson. */
export const PARTS_IPA: Record<string, LessonParts> = {
  "lam-quen-bang-ipa": lamQuenBangIpa,
  "nguyen-am-ngan-va-dai": nguyenAmNganVaDai,
  "nguyen-am-doi": nguyenAmDoi,
  "phu-am-huu-thanh-vo-thanh": phuAmHuuThanhVoThanh,
  "nhung-am-nguoi-viet-hay-lan": nhungAmNguoiVietHayLan,
  "am-cuoi": amCuoi,
  "duoi-s-va-ed": duoiSVaEd,
  "trong-am-tu": trongAmTu,
  "nhan-cau-noi-am-ngu-dieu": nhanCauNoiAmNguDieu,
  "noi-am-va-giam-am": noiAmVaGiamAm,
};
