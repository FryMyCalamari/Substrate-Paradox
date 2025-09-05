uniform sampler2D uEnvironmentTexture;
uniform sampler2D uOrganismTexture;
uniform float uTime;
uniform vec2 uResolution;

varying vec2 vUv;
varying vec3 vPosition;

// Color utilities
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

// Noise function for subtle animation
float noise(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  vec2 coord = vUv;
  
  // Sample textures
  vec4 envData = texture2D(uEnvironmentTexture, coord);
  vec4 orgData = texture2D(uOrganismTexture, coord);
  
  // Extract data
  float r1 = envData.r; // Resource 1 (food)
  float r2 = envData.g; // Resource 2 (water)
  float landType = envData.b; // 1.0 = land, 0.0 = water
  
  float leniaIntensity = orgData.r;
  float particleIntensity = orgData.g;
  
  // Base environment color
  vec3 baseColor = vec3(0.0);
  if (landType > 0.5) {
    // Land color (darker brown to contrast with food)
    baseColor = vec3(0.08, 0.06, 0.02);
  } else {
    // Water color (darker blue to contrast with water resources)
    baseColor = vec3(0.01, 0.03, 0.15);
  }
  
  // Make resources much more visible with stronger colors
  vec3 resourceColor = vec3(0.0);
  
  // R1 (food) as bright green/yellow - much more visible
  if (r1 > 0.01) {
    float foodIntensity = smoothstep(0.0, 1.0, r1);
    resourceColor += vec3(foodIntensity * 0.8, foodIntensity * 1.0, foodIntensity * 0.3);
    // Add pulsing effect to make food more noticeable
    float pulse = 0.8 + 0.2 * sin(uTime * 4.0 + coord.x * 30.0 + coord.y * 30.0);
    resourceColor *= pulse;
  }
  
  // R2 (water resource) as bright cyan/blue
  if (r2 > 0.01) {
    float waterIntensity = smoothstep(0.0, 1.0, r2);
    resourceColor += vec3(waterIntensity * 0.2, waterIntensity * 0.8, waterIntensity * 1.0);
  }
  
  // Organism visualization
  vec3 organismColor = vec3(0.0);
  
  // Lenia organisms as bright cyan/white with pulsing
  float leniaPulse = 0.8 + 0.2 * sin(uTime * 3.0 + coord.x * 20.0 + coord.y * 20.0);
  organismColor += leniaIntensity * vec3(0.7, 1.0, 1.0) * leniaPulse;
  
  // Particle organisms as orange/red with slight flicker
  float particleFlicker = 0.9 + 0.1 * noise(coord * 50.0 + uTime * 2.0);
  organismColor += particleIntensity * vec3(1.0, 0.5, 0.1) * particleFlicker;
  
  // Combine all colors with better blending
  vec3 finalColor = baseColor;
  
  // Resources should be very prominent
  finalColor += resourceColor;
  
  // Organisms should be clearly visible above everything else
  finalColor += organismColor;
  
  // Ensure minimum contrast for visibility
  finalColor = max(finalColor, vec3(0.02));
  
  // Add subtle environmental animation only where there are no organisms or strong resources
  if (leniaIntensity < 0.1 && particleIntensity < 0.1 && r1 < 0.2 && r2 < 0.2) {
    float envAnimation = 0.01 * sin(uTime * 0.5 + coord.x * 3.0 + coord.y * 3.0);
    finalColor += vec3(envAnimation * 0.3, envAnimation * 0.5, envAnimation * 0.2);
  }
  
  // Ensure colors stay in valid range
  finalColor = clamp(finalColor, 0.0, 1.0);
  
  gl_FragColor = vec4(finalColor, 1.0);
}
