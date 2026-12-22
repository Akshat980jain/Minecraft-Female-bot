package com.example.golemfamily.client;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;

public interface IronGolemRenderStateAccess {
    GolemGender golemfamily$getGender();
    void golemfamily$setGender(GolemGender gender);
    GolemLifeStage golemfamily$getLifeStage();
    void golemfamily$setLifeStage(GolemLifeStage stage);
}
