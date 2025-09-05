#version 310 es

// Particle physics compute shader
layout(local_size_x = 64, local_size_z = 1) in;

// Particle data buffers
layout(std430, binding = 0) restrict buffer ParticlePositions {
    vec2 positions[];
};

layout(std430, binding = 1) restrict buffer ParticleVelocities {
    vec2 velocities[];
};

layout(std430, binding = 2) restrict buffer ParticleProperties {
    vec4 properties[]; // x: energy, y: age, z: type, w: mass
};

// Environment texture for interaction
layout(rgba32f, binding = 3) uniform image2D uEnvironment;

// Uniforms
uniform float uDeltaTime;
uniform float uTime;
uniform vec2 uWorldSize;
uniform int uParticleCount;
uniform float uSpringStrength;
uniform float uDamping;
uniform float uFeedingRadius;

// Random number generation
float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

// Smooth sampling from environment
vec4 sampleEnvironmentSmooth(vec2 worldPos) {
    vec2 uv = worldPos / uWorldSize;
    
    // Bilinear interpolation for smooth sampling
    vec2 texSize = vec2(imageSize(uEnvironment));
    vec2 texCoord = uv * texSize - 0.5;
    vec2 f = fract(texCoord);
    ivec2 i = ivec2(floor(texCoord));
    
    // Sample four neighboring pixels
    vec4 a = imageLoad(uEnvironment, ivec2(mod(vec2(i), texSize)));
    vec4 b = imageLoad(uEnvironment, ivec2(mod(vec2(i + ivec2(1, 0)), texSize)));
    vec4 c = imageLoad(uEnvironment, ivec2(mod(vec2(i + ivec2(0, 1)), texSize)));
    vec4 d = imageLoad(uEnvironment, ivec2(mod(vec2(i + ivec2(1, 1)), texSize)));
    
    // Bilinear interpolation
    vec4 result = mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    return result;
}

void main() {
    uint index = gl_GlobalInvocationID.x;
    if (index >= uint(uParticleCount)) return;
    
    vec2 pos = positions[index];
    vec2 vel = velocities[index];
    vec4 props = properties[index];
    
    float energy = props.x;
    float age = props.y;
    float particleType = props.z;
    float mass = props.w;
    
    // Environmental forces
    vec4 envData = sampleEnvironmentSmooth(pos);
    float food = envData.r;
    float water = envData.g;
    
    // Feeding behavior - smooth gradient following
    vec2 foodGradient = vec2(0.0);
    float sampleRadius = uFeedingRadius;
    
    for (int i = 0; i < 8; i++) {
        float angle = float(i) * 6.28318 / 8.0;
        vec2 samplePos = pos + vec2(cos(angle), sin(angle)) * sampleRadius;
        vec4 sampleEnv = sampleEnvironmentSmooth(samplePos);
        
        float gradientStrength = (sampleEnv.r + sampleEnv.g * 0.5) - (food + water * 0.5);
        foodGradient += vec2(cos(angle), sin(angle)) * gradientStrength;
    }
    
    // Apply smooth feeding force
    vec2 feedingForce = normalize(foodGradient) * length(foodGradient) * 0.5;
    
    // Flocking behavior with other particles
    vec2 separation = vec2(0.0);
    vec2 alignment = vec2(0.0);
    vec2 cohesion = vec2(0.0);
    int neighborCount = 0;
    
    // Check neighbors for flocking (simplified for performance)
    for (uint i = 0u; i < min(uint(uParticleCount), 64u); i++) {
        if (i == index) continue;
        
        vec2 neighborPos = positions[i];
        vec2 diff = pos - neighborPos;
        
        // Wrap around world boundaries
        if (diff.x > uWorldSize.x * 0.5) diff.x -= uWorldSize.x;
        if (diff.x < -uWorldSize.x * 0.5) diff.x += uWorldSize.x;
        if (diff.y > uWorldSize.y * 0.5) diff.y -= uWorldSize.y;
        if (diff.y < -uWorldSize.y * 0.5) diff.y += uWorldSize.y;
        
        float distance = length(diff);
        
        if (distance < 20.0 && distance > 0.1) {
            // Separation
            separation += normalize(diff) / distance;
            
            // Alignment
            alignment += velocities[i];
            
            // Cohesion
            cohesion += neighborPos;
            
            neighborCount++;
        }
    }
    
    vec2 force = vec2(0.0);
    
    if (neighborCount > 0) {
        // Average flocking forces
        separation /= float(neighborCount);
        alignment /= float(neighborCount);
        cohesion /= float(neighborCount);
        
        // Apply flocking forces
        force += separation * 0.3;  // Separation
        force += (alignment - vel) * 0.1;  // Alignment
        force += (cohesion - pos) * 0.05;  // Cohesion
    }
    
    // Add feeding force
    force += feedingForce;
    
    // Add some organic noise
    float noiseX = hash(pos + uTime) - 0.5;
    float noiseY = hash(pos.yx + uTime) - 0.5;
    force += vec2(noiseX, noiseY) * 0.1;
    
    // Update velocity with damping
    vel = vel * (1.0 - uDamping * uDeltaTime) + force * uDeltaTime;
    
    // Limit velocity
    float maxSpeed = 2.0 + energy * 0.01;
    if (length(vel) > maxSpeed) {
        vel = normalize(vel) * maxSpeed;
    }
    
    // Update position
    pos += vel * uDeltaTime;
    
    // Wrap around world boundaries
    pos = mod(pos + uWorldSize, uWorldSize);
    
    // Update energy based on environment
    float energyChange = (food + water) * 0.01 - 0.005; // Base metabolism
    energy = clamp(energy + energyChange * uDeltaTime, 0.0, 200.0);
    age += uDeltaTime;
    
    // Store results
    positions[index] = pos;
    velocities[index] = vel;
    properties[index] = vec4(energy, age, particleType, mass);
}