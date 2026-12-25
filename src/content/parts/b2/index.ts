import type { LessonParts } from "../../types";
import cacThiHoanThanhTiepDien from "./cac-thi-hoan-thanh-tiep-dien";
import cauTaoTuVaKetHopTu from "./cau-tao-tu-va-ket-hop-tu";
import damPhanVaThuyetPhuc from "./dam-phan-va-thuyet-phuc";
import dieuKienKhongChiIf from "./dieu-kien-khong-chi-if";
import dongTuKhuyetThieuQuaKhu from "./dong-tu-khuyet-thieu-qua-khu";
import giaDinhKhongThat from "./gia-dinh-khong-that";
import goiDienVaHopTrucTuyen from "./goi-dien-va-hop-truc-tuyen";
import hopVaThaoLuan from "./hop-va-thao-luan";
import maoTu from "./mao-tu";
import moTaSoLieu from "./mo-ta-so-lieu";
import nhoVaSaiBao from "./nho-va-sai-bao";
import nhuongBoVaDoiLap from "./nhuong-bo-va-doi-lap";
import rutGonMenhDe from "./rut-gon-menh-de";
import thanPhienVaXuLy from "./than-phien-va-xu-ly";
import thuyetTrinh from "./thuyet-trinh";
import tiecNuoiVaGiaDinh from "./tiec-nuoi-va-gia-dinh";
import toVHayVIng from "./to-v-hay-v-ing";
import tuNoiNangCao from "./tu-noi-nang-cao";
import tuongThuatLoiNoi from "./tuong-thuat-loi-noi";
import vietEmailChuyenNghiep from "./viet-email-chuyen-nghiep";

/** What the short sessions of the B2 lessons need on top of the lessons, by lesson. */
export const PARTS_B2: Record<string, LessonParts> = {
  "viet-email-chuyen-nghiep": vietEmailChuyenNghiep,
  "hop-va-thao-luan": hopVaThaoLuan,
  "tuong-thuat-loi-noi": tuongThuatLoiNoi,
  "goi-dien-va-hop-truc-tuyen": goiDienVaHopTrucTuyen,
  "cac-thi-hoan-thanh-tiep-dien": cacThiHoanThanhTiepDien,
  "tiec-nuoi-va-gia-dinh": tiecNuoiVaGiaDinh,
  "dieu-kien-khong-chi-if": dieuKienKhongChiIf,
  "dong-tu-khuyet-thieu-qua-khu": dongTuKhuyetThieuQuaKhu,
  "gia-dinh-khong-that": giaDinhKhongThat,
  "to-v-hay-v-ing": toVHayVIng,
  "thuyet-trinh": thuyetTrinh,
  "mo-ta-so-lieu": moTaSoLieu,
  "tu-noi-nang-cao": tuNoiNangCao,
  "nhuong-bo-va-doi-lap": nhuongBoVaDoiLap,
  "rut-gon-menh-de": rutGonMenhDe,
  "dam-phan-va-thuyet-phuc": damPhanVaThuyetPhuc,
  "mao-tu": maoTu,
  "nho-va-sai-bao": nhoVaSaiBao,
  "cau-tao-tu-va-ket-hop-tu": cauTaoTuVaKetHopTu,
  "than-phien-va-xu-ly": thanPhienVaXuLy,
};
