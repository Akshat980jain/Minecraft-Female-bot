package com.example.golemfamily.client;

import com.example.golemfamily.data.GolemGender;
import com.example.golemfamily.data.GolemLifeStage;
import com.example.golemfamily.data.GolemOre;
import com.example.golemfamily.data.GolemSize;

public interface IronGolemRenderStateAccess {
    GolemGender golemfamily$getGender();
    void golemfamily$setGender(GolemGender gender);
    GolemLifeStage golemfamily$getLifeStage();
    void golemfamily$setLifeStage(GolemLifeStage stage);
    GolemSize golemfamily$getSize();
    void golemfamily$setSize(GolemSize size);
    GolemOre golemfamily$getOre();
    void golemfamily$setOre(GolemOre ore);
}
