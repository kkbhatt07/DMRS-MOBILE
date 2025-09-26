from pydantic import BaseModel, EmailStr

class User(BaseModel):
    farmer_id:str
    name:str
    password:str
    mobile_no:str
    land:str 
    crop:str

class UserLogin(BaseModel):
    farmer_id:str
    password:str