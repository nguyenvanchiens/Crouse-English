import type { LessonParts } from "../../types";
import bayToYKien from "./bay-to-y-kien";
import biDongMoiThi from "./bi-dong-moi-thi";
import cauHoiDuoi from "./cau-hoi-duoi";
import cauHoiGianTiep from "./cau-hoi-gian-tiep";
import cauTuongThuat from "./cau-tuong-thuat";
import congViecVaPhongVan from "./cong-viec-va-phong-van";
import cumDongTuThongDung from "./cum-dong-tu-thong-dung";
import daDuocBaoLau from "./da-duoc-bao-lau";
import dongTuTheoSau from "./dong-tu-theo-sau";
import hienTaiHoanThanhTiepDien from "./hien-tai-hoan-thanh-tiep-dien";
import keLaiMotChuyen from "./ke-lai-mot-chuyen";
import menhDeQuanHe from "./menh-de-quan-he";
import myselfVaEachOther from "./myself-va-each-other";
import neuThi from "./neu-thi";
import quaKhuHoanThanh from "./qua-khu-hoan-thanh";
import quyDinhVaMucDich from "./quy-dinh-va-muc-dich";
import soSanhNangCao from "./so-sanh-nang-cao";
import suyDoanHienTai from "./suy-doan-hien-tai";
import tinTucVaSuViec from "./tin-tuc-va-su-viec";
import tuongLaiTiepDienHoanThanh from "./tuong-lai-tiep-dien-hoan-thanh";
import wouldVaUsedTo from "./would-va-used-to";

/** What the short sessions of the B1 lessons need on top of the lessons, by lesson. */
export const PARTS_B1: Record<string, LessonParts> = {
  "ke-lai-mot-chuyen": keLaiMotChuyen,
  "da-duoc-bao-lau": daDuocBaoLau,
  "qua-khu-hoan-thanh": quaKhuHoanThanh,
  "would-va-used-to": wouldVaUsedTo,
  "hien-tai-hoan-thanh-tiep-dien": hienTaiHoanThanhTiepDien,
  "tuong-lai-tiep-dien-hoan-thanh": tuongLaiTiepDienHoanThanh,
  "dong-tu-theo-sau": dongTuTheoSau,
  "quy-dinh-va-muc-dich": quyDinhVaMucDich,
  "suy-doan-hien-tai": suyDoanHienTai,
  "neu-thi": neuThi,
  "cong-viec-va-phong-van": congViecVaPhongVan,
  "bay-to-y-kien": bayToYKien,
  "cau-hoi-duoi": cauHoiDuoi,
  "cau-hoi-gian-tiep": cauHoiGianTiep,
  "cau-tuong-thuat": cauTuongThuat,
  "tin-tuc-va-su-viec": tinTucVaSuViec,
  "bi-dong-moi-thi": biDongMoiThi,
  "menh-de-quan-he": menhDeQuanHe,
  "myself-va-each-other": myselfVaEachOther,
  "so-sanh-nang-cao": soSanhNangCao,
  "cum-dong-tu-thong-dung": cumDongTuThongDung,
};
