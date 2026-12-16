import { icon } from "../components/icons.js";
import { loadSampleDataset } from "../hooks/sample.js";

function renderHelpView(container) {
  container.innerHTML = `
    <div class="view-animate">
      <div class="split-grid">
        <div class="paper-card card-col">
          <div class="card-header">
            <h2>Dành cho người mới dùng lần đầu</h2>
            <button type="button" id="help-try-sample" class="btn btn-primary btn-sm">${icon("sparkles")} <span>Chạy thử với dữ liệu mẫu</span></button>
          </div>
          <p class="card-desc">ExamDesk giải quyết bài toán xếp lịch thi học kỳ chỉ với 3 bước trực quan trên cùng một màn hình:</p>
          <div class="choice-list">
            <div class="choice-tile" style="cursor:default;">
              <span class="choice-circle c0"><b>01</b></span>
              <span class="choice-body">
                <span class="choice-title">Nhập Môn thi, Ca thi và Phòng thi</span>
                <span class="choice-sub" style="white-space:normal;">Tải lên 3 tệp CSV từ Excel hoặc gõ trực tiếp vào bảng. Nếu có danh sách mã sinh viên, hệ thống tự phát hiện môn trùng sinh viên để tách khác ca.</span>
              </span>
            </div>
            <div class="choice-tile" style="cursor:default;">
              <span class="choice-circle c1"><b>02</b></span>
              <span class="choice-body">
                <span class="choice-title">Tự động xếp lịch không xung đột</span>
                <span class="choice-sub" style="white-space:normal;">Ứng dụng chạy song song các thuật toán tô màu đồ thị (DSATUR, Welsh-Powell...) & AI để tìm phương án tốn ít ca nhất và đủ phòng/giám thị.</span>
              </span>
            </div>
            <div class="choice-tile" style="cursor:default;">
              <span class="choice-circle c2"><b>03</b></span>
              <span class="choice-body">
                <span class="choice-title">Tra cứu nhanh & Xuất ra Excel (CSV)</span>
                <span class="choice-sub" style="white-space:normal;">Gõ mã sinh viên bất kỳ vào ô tìm kiếm để xem lịch thi riêng của sinh viên đó, rồi xuất tệp CSV theo môn hoặc theo phòng.</span>
              </span>
            </div>
          </div>
        </div>

        <div class="paper-card card-col">
          <div class="card-header">
            <h2>Giải thích nhanh thuật ngữ & Phím tắt</h2>
          </div>
          <div class="table-scroll">
            <table class="data-grid readonly">
              <thead>
                <tr><th>Mục / Phím tắt</th><th>Ý nghĩa dễ hiểu</th></tr>
              </thead>
              <tbody>
                <tr><td><b>Ca cho phép (để trống)</b></td><td>Để trống nghĩa là môn được phép xếp vào bất kỳ ca thi nào.</td></tr>
                <tr><td><b>Ca mở phòng (để trống)</b></td><td>Để trống nghĩa là phòng mở cửa dùng được cho mọi ca thi.</td></tr>
                <tr><td><b>Môn khác ca</b></td><td>Điền mã môn bắt buộc phải thi khác giờ với môn này (nếu không nhập mã SV).</td></tr>
                <tr><td><b>Điểm phạt</b></td><td>Điểm càng nhỏ càng tốt (sinh viên ít bị thi 2 ca sát nhau hoặc tách lẻ phòng).</td></tr>
                <tr><td><b>Ctrl + Enter</b></td><td>Bấm nhanh nút hành động chính ở góc phải trên màn hình.</td></tr>
                <tr><td><b>Phím F4</b></td><td>Mở/đóng khung dán danh sách mã sinh viên ở bảng Môn thi.</td></tr>
                <tr><td><b>Phím Insert</b></td><td>Thêm nhanh 1 dòng mới vào bảng đang mở.</td></tr>
                <tr><td><b>Phím Esc</b></td><td>Dừng lượt xếp lịch đang chạy hoặc đóng khung công cụ phụ.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  document.getElementById("help-try-sample").addEventListener("click", loadSampleDataset);
}

export { renderHelpView };
