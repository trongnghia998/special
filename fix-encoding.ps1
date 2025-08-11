# Script to fix Vietnamese encoding issues in HTML files

Write-Host "Starting Vietnamese encoding fix..." -ForegroundColor Green

$fixes = @{
    # Common broken patterns
    '�ang K�' = 'Đăng Ký'
    '�ang nh\?p' = 'Đăng nhập'  
    '�ang xu\?t' = 'Đăng xuất'
    '�\?t L\?i' = 'Đặt Lại'
    '��' = 'Đã'
    
    # Specific words
    'T�n' = 'Tên'
    'Ng�y' = 'Ngày'
    'Th�ng' = 'Tháng'
    'Gi\?i t�nh' = 'Giới tính'
    'Ch\?n gi\?i t�nh' = 'Chọn giới tính'
    'T\?o T�i Kho\?n' = 'Tạo Tài Khoản'
    'Qu�n M\?t Kh\?u' = 'Quên Mật Khẩu'
    
    # Phrases
    'Kh\?i T\?o H�nh Tr�nh' = 'Khởi Tạo Hành Trình'
    'Gia nh\?p v�o vu tr\? c\?a ch�ng t�i' = 'Gia nhập vào vũ trụ của chúng tôi'
    'Kh�i Ph\?c T�n Hi\?u' = 'Khôi Phục Tín Hiệu'
    'L\?y l\?i quy\?n truy c\?p v�o thi�n h�' = 'Lấy lại quyền truy cập vào thiên hà'
    'B\?o m\?t t�i kho\?n c\?a b\?n l� uu ti�n h�ng d\?u' = 'Bảo mật tài khoản của bạn là ưu tiên hàng đầu'
    'Nh\?p email d\? ch�ng t�i g\?i li�n k\?t kh�i ph\?c m\?t kh\?u' = 'Nhập email để chúng tôi gửi liên kết khôi phục mật khẩu'
    'G\?i Li�n K\?t' = 'Gửi Liên Kết'
    'Quay l\?i �ang nh\?p' = 'Quay lại Đăng nhập'
    'M\?t kh\?u m\?i c\?a b\?n ph\?i kh�c v\?i m\?t kh\?u d� s\? d\?ng tru\?c d�' = 'Mật khẩu mới của bạn phải khác với mật khẩu đã sử dụng trước đó'
    
    # Navigation/UI
    'Kh�m ph�' = 'Khám phá'
    'C�i d\?t' = 'Cài đặt'
    'T�m ki\?m trong vu tr\?' = 'Tìm kiếm trong vũ trụ'
    'T�m ki\?m d\?a di\?m, th\?nh ph\?' = 'Tìm kiếm địa điểm, thành phố'
    'Th\?nh h�nh' = 'Thịnh hành'
    'C�i d\?t s\?p ra m\?t!' = 'Cài đặt sắp ra mắt!'
    'G\?i � cho b\?n' = 'Gợi ý cho bạn'
    'Theo d�i' = 'Theo dõi'
}

Get-ChildItem -Path "pages" -Filter "*.html" | ForEach-Object {
    $content = Get-Content $_.FullName -Encoding UTF8 -Raw
    $originalContent = $content
    
    foreach($pattern in $fixes.Keys) {
        $content = $content -replace $pattern, $fixes[$pattern]
    }
    
    # Additional single character fixes
    $content = $content -replace '�', 'ă'
    $content = $content -replace '\?', 'ở'
    
    if($content -ne $originalContent) {
        Set-Content $_.FullName -Value $content -Encoding UTF8 -NoNewline
        Write-Host "✅ Fixed encoding in $($_.Name)" -ForegroundColor Green
    } else {
        Write-Host "⏭️  No changes needed in $($_.Name)" -ForegroundColor Gray
    }
}

Write-Host "Encoding fix completed!" -ForegroundColor Green
