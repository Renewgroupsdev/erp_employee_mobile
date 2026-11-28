#import <Foundation/Foundation.h>
#import <AppSpecs/AppSpecs.h>

NS_ASSUME_NONNULL_BEGIN

/// VPN check for attendance. JS spec: src/core/security/specs/NativeDeviceSecurity.ts
@interface RCTDeviceSecurity : NSObject <NativeDeviceSecuritySpec>
@end

NS_ASSUME_NONNULL_END
