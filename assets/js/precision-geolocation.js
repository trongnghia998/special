// High-Precision Geolocation System for Maps
class PrecisionGeolocation {
    constructor() {
        this.watchId = null;
        this.currentPosition = null;
        this.positionHistory = [];
        this.accuracy = null;
        this.isHighAccuracyEnabled = false;
        this.callbacks = {
            onPositionUpdate: null,
            onAccuracyChange: null,
            onError: null
        };
    }

    /**
     * Get high-precision location with advanced options
     */
    async getHighPrecisionLocation(options = {}) {
        const defaultOptions = {
            enableHighAccuracy: true,
            timeout: 60000, // 60 seconds timeout
            maximumAge: 30000, // 30 seconds cache
            desiredAccuracy: 5, // 5 meters desired accuracy
            retryAttempts: 3,
            useWatchPosition: true
        };

        const settings = { ...defaultOptions, ...options };

        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation không được hỗ trợ trên thiết bị này'));
                return;
            }

            this.callbacks.onPositionUpdate = resolve;
            this.callbacks.onError = reject;

            if (settings.useWatchPosition) {
                this.startContinuousTracking(settings);
            } else {
                this.getCurrentPositionWithRetry(settings);
            }
        });
    }

    /**
     * Start continuous high-precision tracking
     */
    startContinuousTracking(options) {
        console.log('🎯 Bắt đầu theo dõi vị trí chính xác cao...');
        
        const geolocationOptions = {
            enableHighAccuracy: true,
            timeout: options.timeout,
            maximumAge: 0, // Always get fresh position for continuous tracking
        };

        // Clear existing watch
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
        }

        this.watchId = navigator.geolocation.watchPosition(
            (position) => this.handlePositionSuccess(position, options),
            (error) => this.handlePositionError(error),
            geolocationOptions
        );

        this.isHighAccuracyEnabled = true;
    }

    /**
     * Get current position with retry mechanism
     */
    async getCurrentPositionWithRetry(options) {
        let attempts = 0;
        let bestPosition = null;
        let bestAccuracy = Infinity;

        while (attempts < options.retryAttempts) {
            try {
                const position = await this.getSinglePosition({
                    enableHighAccuracy: true,
                    timeout: options.timeout,
                    maximumAge: attempts === 0 ? 0 : options.maximumAge
                });

                // Track the most accurate position
                if (position.coords.accuracy < bestAccuracy) {
                    bestPosition = position;
                    bestAccuracy = position.coords.accuracy;
                }

                // If we achieved desired accuracy, use it
                if (position.coords.accuracy <= options.desiredAccuracy) {
                    console.log(`✅ Đạt được độ chính xác mong muốn: ${position.coords.accuracy}m`);
                    this.handlePositionSuccess(position, options);
                    return;
                }

                attempts++;
                console.log(`🎯 Lần thử ${attempts}: Độ chính xác ${position.coords.accuracy}m`);

            } catch (error) {
                attempts++;
                console.warn(`⚠️ Lần thử ${attempts} thất bại:`, error.message);
                
                if (attempts >= options.retryAttempts) {
                    if (bestPosition) {
                        console.log(`🎯 Sử dụng vị trí tốt nhất tìm được: ${bestAccuracy}m`);
                        this.handlePositionSuccess(bestPosition, options);
                        return;
                    } else {
                        this.handlePositionError(error);
                        return;
                    }
                }

                // Wait before retry
                await this.delay(1000 * attempts);
            }
        }
    }

    /**
     * Get a single position reading
     */
    getSinglePosition(options) {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, options);
        });
    }

    /**
     * Handle successful position reading
     */
    handlePositionSuccess(position, options) {
        const coords = position.coords;
        
        console.log('📍 Vị trí mới:', {
            lat: coords.latitude.toFixed(6),
            lng: coords.longitude.toFixed(6),
            accuracy: coords.accuracy ? `${coords.accuracy.toFixed(1)}m` : 'N/A',
            altitude: coords.altitude ? `${coords.altitude.toFixed(1)}m` : 'N/A',
            heading: coords.heading ? `${coords.heading.toFixed(1)}°` : 'N/A',
            speed: coords.speed ? `${coords.speed.toFixed(1)}m/s` : 'N/A'
        });

        // Update current position
        this.currentPosition = position;
        this.accuracy = coords.accuracy;
        
        // Add to history for trend analysis
        this.positionHistory.push({
            position: position,
            timestamp: Date.now(),
            accuracy: coords.accuracy
        });

        // Keep only last 10 positions
        if (this.positionHistory.length > 10) {
            this.positionHistory.shift();
        }

        // Call callback if set
        if (this.callbacks.onPositionUpdate) {
            this.callbacks.onPositionUpdate(position);
        }

        // Check if accuracy improved
        if (this.callbacks.onAccuracyChange) {
            this.callbacks.onAccuracyChange(coords.accuracy);
        }
    }

    /**
     * Handle position error
     */
    handlePositionError(error) {
        let errorMessage = 'Lỗi không xác định';
        
        switch(error.code) {
            case error.PERMISSION_DENIED:
                errorMessage = 'Người dùng từ chối chia sẻ vị trí. Vui lòng cho phép truy cập vị trí trong cài đặt trình duyệt.';
                break;
            case error.POSITION_UNAVAILABLE:
                errorMessage = 'Thông tin vị trí không khả dụng. Vui lòng kiểm tra GPS và kết nối mạng.';
                break;
            case error.TIMEOUT:
                errorMessage = 'Yêu cầu vị trí hết thời gian. Vui lòng thử lại.';
                break;
        }

        console.error('❌ Lỗi định vị:', errorMessage);
        
        if (this.callbacks.onError) {
            this.callbacks.onError(new Error(errorMessage));
        }
    }

    /**
     * Get smoothed position from history
     */
    getSmoothedPosition() {
        if (this.positionHistory.length === 0) {
            return this.currentPosition;
        }

        // Use weighted average based on accuracy (lower accuracy = lower weight)
        let totalWeight = 0;
        let weightedLat = 0;
        let weightedLng = 0;

        this.positionHistory.forEach(entry => {
            const weight = 1 / (entry.accuracy + 1); // +1 to avoid division by zero
            totalWeight += weight;
            weightedLat += entry.position.coords.latitude * weight;
            weightedLng += entry.position.coords.longitude * weight;
        });

        const smoothedPosition = {
            ...this.currentPosition,
            coords: {
                ...this.currentPosition.coords,
                latitude: weightedLat / totalWeight,
                longitude: weightedLng / totalWeight
            }
        };

        return smoothedPosition;
    }

    /**
     * Stop tracking
     */
    stopTracking() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
            this.isHighAccuracyEnabled = false;
            console.log('🛑 Dừng theo dõi vị trí');
        }
    }

    /**
     * Get current accuracy level description
     */
    getAccuracyDescription() {
        if (!this.accuracy) return 'Chưa xác định';
        
        if (this.accuracy <= 5) return 'Rất chính xác';
        if (this.accuracy <= 10) return 'Chính xác cao';
        if (this.accuracy <= 25) return 'Chính xác';
        if (this.accuracy <= 50) return 'Chính xác vừa';
        if (this.accuracy <= 100) return 'Chính xác thấp';
        return 'Rất kém chính xác';
    }

    /**
     * Check if position is accurate enough
     */
    isAccurateEnough(desiredAccuracy = 10) {
        return this.accuracy !== null && this.accuracy <= desiredAccuracy;
    }

    /**
     * Delay utility
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Calculate distance between two positions
     */
    calculateDistance(pos1, pos2) {
        const R = 6371e3; // Earth's radius in meters
        const φ1 = pos1.latitude * Math.PI / 180;
        const φ2 = pos2.latitude * Math.PI / 180;
        const Δφ = (pos2.latitude - pos1.latitude) * Math.PI / 180;
        const Δλ = (pos2.longitude - pos1.longitude) * Math.PI / 180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c; // Distance in meters
    }

    /**
     * Check if location services are enabled
     */
    async checkLocationPermissions() {
        if (!navigator.permissions) {
            return { state: 'unavailable' };
        }

        try {
            const permission = await navigator.permissions.query({name: 'geolocation'});
            return permission;
        } catch (error) {
            return { state: 'unavailable' };
        }
    }

    /**
     * Request permission for location access
     */
    async requestLocationPermission() {
        const permission = await this.checkLocationPermissions();
        
        if (permission.state === 'denied') {
            throw new Error('Quyền truy cập vị trí bị từ chối. Vui lòng cấp quyền trong cài đặt trình duyệt.');
        }

        if (permission.state === 'granted') {
            return true;
        }

        // Try to get position to trigger permission request
        try {
            await this.getSinglePosition({ timeout: 10000 });
            return true;
        } catch (error) {
            throw new Error('Không thể lấy quyền truy cập vị trí.');
        }
    }
}
