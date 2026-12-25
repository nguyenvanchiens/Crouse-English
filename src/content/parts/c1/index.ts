import type { LessonParts } from "../../types";
import bangThaiCach from "./bang-thai-cach";
import biDongNangCao from "./bi-dong-nang-cao";
import cauCheVaNhanManh from "./cau-che-va-nhan-manh";
import cauTaoTu from "./cau-tao-tu";
import daoNguDeNhanManh from "./dao-ngu-de-nhan-manh";
import dieuKienNangCao from "./dieu-kien-nang-cao";
import dongTuTuongThuat from "./dong-tu-tuong-thuat";
import lapLuanVaPhanBien from "./lap-luan-va-phan-bien";
import menhDeQuanHeNangCao from "./menh-de-quan-he-nang-cao";
import ngonNguTinhTe from "./ngon-ngu-tinh-te";
import noiTuNhien from "./noi-tu-nhien";
import tinhLuocVaThayThe from "./tinh-luoc-va-thay-the";
import trangTuBinhLuan from "./trang-tu-binh-luan";
import tuDeNhamVaNgonNguUocLuong from "./tu-de-nham-va-ngon-ngu-uoc-luong";
import tuongLaiNangCao from "./tuong-lai-nang-cao";
import vanPhongHocThuat from "./van-phong-hoc-thuat";
import vietLuanVaTomTat from "./viet-luan-va-tom-tat";

/** What the short sessions of the C1 lessons need on top of the lessons, by lesson. */
export const PARTS_C1: Record<string, LessonParts> = {
  "noi-tu-nhien": noiTuNhien,
  "tinh-luoc-va-thay-the": tinhLuocVaThayThe,
  "tuong-lai-nang-cao": tuongLaiNangCao,
  "cau-tao-tu": cauTaoTu,
  "tu-de-nham-va-ngon-ngu-uoc-luong": tuDeNhamVaNgonNguUocLuong,
  "dao-ngu-de-nhan-manh": daoNguDeNhanManh,
  "cau-che-va-nhan-manh": cauCheVaNhanManh,
  "dieu-kien-nang-cao": dieuKienNangCao,
  "bang-thai-cach": bangThaiCach,
  "lap-luan-va-phan-bien": lapLuanVaPhanBien,
  "dong-tu-tuong-thuat": dongTuTuongThuat,
  "bi-dong-nang-cao": biDongNangCao,
  "menh-de-quan-he-nang-cao": menhDeQuanHeNangCao,
  "ngon-ngu-tinh-te": ngonNguTinhTe,
  "van-phong-hoc-thuat": vanPhongHocThuat,
  "trang-tu-binh-luan": trangTuBinhLuan,
  "viet-luan-va-tom-tat": vietLuanVaTomTat,
};
