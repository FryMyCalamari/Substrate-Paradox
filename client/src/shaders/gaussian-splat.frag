precision highp float;

// Gaussian splatting fragment shader for smooth organism rendering
uniform sampler2D uOrganismData;
uniform sampler2D uEnvironmentTexture;
uniform float uTime;
uniform vec2 uResolution;
uniform float uSplatRadius;
uniform float uSmoothness;

varying vec2 vUv;

// Smooth noise function
float noise(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

// Smooth interpolation
float smoothstep3(float a, float b, float x) {
    float t = clamp((x - a) / (b - a), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
}

// Gaussian function for smooth splatting
float gaussian2D(vec2 pos, vec2 center, float radius, float intensity) {
    vec2 diff = (pos - center) / radius;
    float distSq = dot(diff, diff);
    
    if (distSq > 1.0) return 0.0;
    
    // Smooth Gaussian falloff
    float gaussian = exp(-distSq * 2.0) * intensity;
    
    // Add organic shape variation
    float angle = atan(diff.y, diff.x);
    float organicVariation = 1.0 + 0.1 * sin(angle * 3.0 + uTime * 2.0);
    
    return gaussian * organicVariation;
}

// Sample environment with smooth filtering
vec4 sampleEnvironmentSmooth(vec2 uv) {
    vec2 texelSize = 1.0 / textureSize(uEnvironmentTexture, 0);
    
    // 4-tap bilinear sampling for smooth environment
    vec4 tl = texture2D(uEnvironmentTexture, uv + vec2(-0.5, -0.5) * texelSize);
    vec4 tr = texture2D(uEnvironmentTexture, uv + vec2(0.5, -0.5) * texelSize);
    vec4 bl = texture2D(uEnvironmentTexture, uv + vec2(-0.5, 0.5) * texelSize);
    vec4 br = texture2D(uEnvironmentTexture, uv + vec2(0.5, 0.5) * texelSize);
    
    vec2 f = fract(uv * textureSize(uEnvironmentTexture, 0));
    vec4 top = mix(tl, tr, f.x);
    vec4 bottom = mix(bl, br, f.x);
    
    return mix(top, bottom, f.y);
}

void main() {
    vec2 coord = vUv;
    vec2 pixelPos = coord * uResolution;
    
    // Sample environment with smooth filtering
    vec4 envData = sampleEnvironmentSmooth(coord);
    float r1 = envData.r;
    float r2 = envData.g;
    float landType = envData.b;
    
    // Base environment color with smooth gradients
    vec3 baseColor = vec3(0.0);
    if (landType > 0.5) {
        // Land with smooth food visualization
        baseColor = vec3(0.08, 0.06, 0.02);
        // Smooth food overlay
        if (r1 > 0.01) {
            float foodIntensity = smoothstep3(0.0, 1.0, r1);
            vec3 foodColor = vec3(0.8, 1.0, 0.3) * foodIntensity;
            
            // Smooth pulsing effect
            float pulse = 0.8 + 0.2 * sin(uTime * 4.0 + coord.x * 20.0 + coord.y * 20.0);
            baseColor += foodColor * pulse * 0.8;
        }
    } else {
        // Water with smooth resource visualization
        baseColor = vec3(0.01, 0.03, 0.15);
        if (r2 > 0.01) {
            float waterIntensity = smoothstep3(0.0, 1.0, r2);
            baseColor += vec3(0.2, 0.8, 1.0) * waterIntensity * 0.6;
        }
    }
    
    // Sample organism data for Gaussian splatting
    vec4 orgData = texture2D(uOrganismData, coord);
    float leniaIntensity = orgData.r;
    float particleIntensity = orgData.g;
    
    vec3 organismColor = vec3(0.0);
    
    // Smooth Lenia organisms with Gaussian splatting
    if (leniaIntensity > 0.01) {
        // Create smooth organic shapes
        float smoothLenia = smoothstep3(0.0, 1.0, leniaIntensity);
        
        // Multi-layer Gaussian for organic appearance
        float innerGlow = gaussian2D(coord, coord, uSplatRadius * 0.5, smoothLenia);
        float outerGlow = gaussian2D(coord, coord, uSplatRadius, smoothLenia * 0.3);
        
        // Organic color variation
        float colorVariation = noise(coord * 50.0 + uTime) * 0.3;
        vec3 leniaColor = vec3(0.2 + colorVariation, 0.8 + colorVariation, 0.6 + colorVariation);
        
        organismColor += leniaColor * (innerGlow + outerGlow);
    }
    
    // Smooth particle organisms with Gaussian splatting
    if (particleIntensity > 0.01) {
        float smoothParticle = smoothstep3(0.0, 1.0, particleIntensity);
        
        // Smaller, more defined Gaussian for particles
        float particleGlow = gaussian2D(coord, coord, uSplatRadius * 0.3, smoothParticle);
        
        // Flickering organic effect
        float flicker = 0.9 + 0.1 * noise(coord * 80.0 + uTime * 3.0);
        vec3 particleColor = vec3(1.0, 0.5, 0.1) * flicker;
        
        organismColor += particleColor * particleGlow;
    }
    
    // Combine with smooth blending
    vec3 finalColor = baseColor + organismColor;
    
    // Ensure minimum contrast
    finalColor = max(finalColor, vec3(0.02));
    
    // Smooth environmental animation in empty areas
    if (leniaIntensity < 0.1 && particleIntensity < 0.1 && r1 < 0.2 && r2 < 0.2) {
        float envAnimation = 0.01 * sin(uTime * 0.5 + coord.x * 2.0 + coord.y * 2.0);
        finalColor += vec3(envAnimation * 0.3, envAnimation * 0.5, envAnimation * 0.2);
    }
    
    // Apply smooth tone mapping for better visual quality
    finalColor = finalColor / (finalColor + vec3(1.0));
    finalColor = pow(finalColor, vec3(1.0 / 2.2)); // Gamma correction
    
    gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
}