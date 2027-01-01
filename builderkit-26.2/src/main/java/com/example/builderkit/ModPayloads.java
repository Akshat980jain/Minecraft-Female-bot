package com.example.builderkit;

import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;

public final class ModPayloads {
    private ModPayloads() {}

    public record OpenGuideS2C() implements CustomPacketPayload {
        public static final Type<OpenGuideS2C> TYPE = new Type<>(BuilderKitMod.id("open_guide"));
        public static final StreamCodec<RegistryFriendlyByteBuf, OpenGuideS2C> CODEC =
            StreamCodec.of((buf, p) -> {}, buf -> new OpenGuideS2C());

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public static void registerServer() {
        PayloadTypeRegistry.clientboundPlay().register(OpenGuideS2C.TYPE, OpenGuideS2C.CODEC);
    }
}
