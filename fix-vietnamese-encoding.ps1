# Vietnamese Character Mapping for Fixing Encoding Issues
$mapping = @{
    '�ang K�' = 'Đăng Ký'
    '�ang nh\?p' = 'Đăng nhập'
    '�ang xu\?t' = 'Đăng xuất' 
    '�\?t L\?i' = 'Đặt Lại'
    'Ch�o M\?ng Phi H�nh Gia' = 'Chào Mừng Phi Hành Gia'
    'Kh\?i T\?o H�nh Tr�nh' = 'Khởi Tạo Hành Trình'
    'Gia nh\?p v�o vu tr\? c\?a ch�ng t�i' = 'Gia nhập vào vũ trụ của chúng tôi'
    'Kh�i Ph\?c T�n Hi\?u' = 'Khôi Phục Tín Hiệu'
    'L\?y l\?i quy\?n truy c\?p v�o thi�n h�' = 'Lấy lại quyền truy cập vào thiên hà'
    'B\?o m\?t t�i kho\?n c\?a b\?n l� uu ti�n h�ng d\?u' = 'Bảo mật tài khoản của bạn là ưu tiên hàng đầu'
    'T�n' = 'Tên'
    'Ng�y sinh' = 'Ngày sinh'
    'Ng�y' = 'Ngày'
    'Th�ng' = 'Tháng'
    'Gi\?i t�nh' = 'Giới tính'
    'Gi\?i T�nh' = 'Giới Tính'
    'Ch\?n gi\?i t�nh' = 'Chọn giới tính'
    'Ch\?n gi\?i T�nh' = 'Chọn Giới Tính'
    'T\?o T�i Kho\?n' = 'Tạo Tài Khoản'
    '�� c� t�i kho\?n' = 'Đã có tài khoản'
    'Qu�n M\?t Kh\?u' = 'Quên Mật Khẩu'
    'Qu�n m\?t kh\?u' = 'Quên mật khẩu'
    'Ghi nh\? t�i' = 'Ghi nhớ tôi'
    'Chua c�' = 'Chưa có'
    '�ang k� mi\?n ph�' = 'Đăng ký miễn phí'
    'Nh\?p email d\? ch�ng t�i g\?i li�n k\?t kh�i ph\?c m\?t kh\?u' = 'Nhập email để chúng tôi gửi liên kết khôi phục mật khẩu'
    'G\?i Li�n K\?t' = 'Gửi Liên Kết'
    'Quay l\?i �ang nh\?p' = 'Quay lại Đăng nhập'
    'M\?t kh\?u m\?i c\?a b\?n ph\?i kh�c v\?i m\?t kh\?u d� s\? d\?ng tru\?c d�' = 'Mật khẩu mới của bạn phải khác với mật khẩu đã sử dụng trước đó'
    'Kh�m ph�' = 'Khám phá'
    'C�i d\?t' = 'Cài đặt'
    'T�m ki\?m trong vu tr\?' = 'Tìm kiếm trong vũ trụ'
    'T�m ki\?m d\?a di\?m, th\?nh ph\?' = 'Tìm kiếm địa điểm, thành phố'
    'Th\?nh h�nh' = 'Thịnh hành'
    'C�i d\?t s\?p ra m\?t!' = 'Cài đặt sắp ra mắt!'
    'G\?i � cho b\?n' = 'Gợi ý cho bạn'
    'Theo d�i' = 'Theo dõi'
}

Write-Host "🔧 Fixing Vietnamese encoding in all HTML files..." -ForegroundColor Cyan

$files = Get-ChildItem -Path "c:\Users\nghia\special4\pages" -Filter "*.html"
foreach ($file in $files) {
    if ($file.Name -eq "login.html") {
        Write-Host "⏭️  Skipping $($file.Name) (already fixed)" -ForegroundColor Yellow
        continue
    }
    
    $content = Get-Content $file.FullName -Raw -Encoding UTF8
    $originalContent = $content
    
    foreach ($broken in $mapping.Keys) {
        $fixed = $mapping[$broken]
        $content = $content -replace [regex]::Escape($broken), $fixed
    }
    
    if ($content -ne $originalContent) {
        Set-Content $file.FullName -Value $content -Encoding UTF8 -NoNewline
        Write-Host "✅ Fixed encoding in $($file.Name)" -ForegroundColor Green
    } else {
        Write-Host "⏭️  No changes needed in $($file.Name)" -ForegroundColor Gray
    }
}

Write-Host "🎉 Vietnamese encoding fix completed!" -ForegroundColor Green
